"""Voix off ElevenLabs (voix « Liam »), avec horaires par mot (endpoint with-timestamps).
Remplace voix.wav + timings.json d'un épisode ; render.py s'utilise ensuite tel quel.
La clé n'est jamais dans le code : le proxy de la session l'ajoute aux requêtes vers api.elevenlabs.io.
Usage : python3 tools/tts_elevenlabs.py episodes/<ep> [--prises 5] [--modele eleven_v3]
"""
import base64, json, os, subprocess, sys, tempfile, urllib.request, urllib.error, wave
import numpy as np

EP = sys.argv[1].rstrip('/')
args = sys.argv[2:]
N_TAKES = int(args[args.index('--prises') + 1]) if '--prises' in args else 5
MODEL = args[args.index('--modele') + 1] if '--modele' in args else 'eleven_v3'
VOICE = os.environ.get('ELEVEN_VOICE_ID', 'TX3LPaxmHKxFdv7VOQHJ')   # « Liam »
SPEED = 1.25            # vitesse finale ×1,25 (accélération sans changer la hauteur)
LEAD, GAP = 0.35, 0.02
SR = 44100


def call(text, model):
    body = json.dumps({'text': text, 'model_id': model, 'language_code': 'fr',
                       'voice_settings': {'stability': 0.5, 'similarity_boost': 0.75, 'style': 0.0,
                                          'use_speaker_boost': True}}).encode()
    req = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
        data=body, headers={'Content-Type': 'application/json', 'xi-api-key': os.environ.get('ELEVEN_KEY', 'proxy')})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)


def decode(mp3_bytes, speed):
    with tempfile.NamedTemporaryFile(suffix='.mp3') as f:
        f.write(mp3_bytes); f.flush()
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f.name, '-af', f'atempo={speed}',
                              '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


sentences = [[w[0] for w in s] for s in json.load(open(f'{EP}/phrases.json'))]
# découpe en N prises longues, de longueur à peu près égale (en mots)
total = sum(len(s) for s in sentences); takes, cur, acc = [], [], 0
for s in sentences:
    cur.append(s); acc += len(s)
    if acc >= total * (len(takes) + 1) / N_TAKES and len(takes) < N_TAKES - 1:
        takes.append(cur); cur = []
if cur:
    takes.append(cur)

audio, t, words, sents = [np.zeros(int(LEAD * SR))], LEAD, [], []
for k, take in enumerate(takes):
    text = ' '.join(' '.join(s) for s in take)
    try:
        res = call(text, MODEL)
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors='replace')[:300]
        if MODEL != 'eleven_multilingual_v2':
            print(f'{MODEL} refusé ({e.code}) : {msg}\n-> nouvel essai avec eleven_multilingual_v2')
            res = call(text, 'eleven_multilingual_v2')
        else:
            raise SystemExit(f'ElevenLabs a refusé : {e.code} {msg}')
    a = decode(base64.b64decode(res['audio_base64']), SPEED)
    al = res.get('normalized_alignment') or res['alignment']
    chars, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    joined = ''.join(chars)
    # coupe les silences de bord pour une voix continue
    nz = np.nonzero(np.abs(a) > 0.02 * np.abs(a).max())[0]
    i0 = max(nz[0] - int(0.01 * SR), 0); a = a[i0: nz[-1] + int(0.05 * SR)]
    off = i0 / SR
    pos = 0
    for s in take:
        s_start = None
        for w in s:
            j = joined.find(w, pos)
            if j < 0:  # texte normalisé différemment : estimation sur la position courante
                j = min(pos, len(chars) - 1)
                e = min(j + len(w), len(chars)) - 1
            else:
                e = j + len(w) - 1
            ws = st[j] / SPEED - off; we = en[e] / SPEED - off
            words.append({'mot': w, 'debut': round(t + max(ws, 0), 3), 'fin': round(t + max(we, ws + 0.05), 3)})
            s_start = words[-1]['debut'] if s_start is None else s_start
            pos = e + 1
        sents.append({'texte': ' '.join(s), 'debut': s_start, 'fin': words[-1]['fin']})
    audio += [a, np.zeros(int(GAP * SR))]
    t += len(a) / SR + GAP
    print(f'prise {k + 1}/{len(takes)} : {len(a) / SR:.1f} s')

y = np.concatenate(audio); y = y / np.abs(y).max() * 0.9
with wave.open(f'{EP}/voix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype(np.int16).tobytes())
json.dump({'duree': round(t, 3), 'mots': words, 'phrases': sents, 'voix': f'elevenlabs/{VOICE}/{MODEL}'},
          open(f'{EP}/timings.json', 'w'), ensure_ascii=False, indent=1)
print('durée voix', round(t, 2), 's,', len(words), 'mots')
