"""Sample Dorothy's recorded lines at 25 Hz for the in-game jaw controller."""
import argparse
from array import array
import json
import math
from pathlib import Path
import subprocess

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    game = Path(__file__).resolve().parents[2]
    lines = json.loads(Path(__file__).with_name('lines.json').read_text())['lines']
    envelopes = {}
    for line in lines:
        if line['role'] != '多萝西':
            continue
        path = game / 'assets' / 'voice' / (line['id'] + '.m4a')
        raw = subprocess.check_output([args.ffmpeg, '-loglevel', 'error', '-i', str(path), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'])
        samples = array('h', raw)
        energy = []
        for start in range(0, len(samples), 320):
            window = samples[start:start + 320]
            rms = math.sqrt(sum(n*n for n in window) / len(window)) / 32768
            energy.append(format(min(15, round(15 * max(0, (rms-.009) / .16) ** .58)), 'x'))
        envelopes[line['id']] = ''.join(energy)
    (game / 'voice-mouth.js').write_text('const dorothyMouth=' + json.dumps(envelopes,separators=(',',':')) + ';\n')
