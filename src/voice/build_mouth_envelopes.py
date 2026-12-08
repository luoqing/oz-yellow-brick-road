"""Publish the dialogue cast. The player measures the decoded audio at playback time."""
import json
from pathlib import Path

if __name__ == '__main__':
    game = Path(__file__).resolve().parents[2]
    lines = json.loads(Path(__file__).with_name('lines.json').read_text())['lines']
    cast = {line['id']: line['role'] for line in lines}
    assert len(cast) == len(lines)
    assert all((game / 'assets' / 'voice' / (clip + '.mp3')).exists() for clip in cast)
    (game / 'voice-mouth.js').write_text('const voiceCast=' + json.dumps(cast, ensure_ascii=False, separators=(',', ':')) + ';\n')
