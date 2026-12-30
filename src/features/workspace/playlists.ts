export type PlaylistId = 'ambient' | 'medieval' | 'classical' | 'lofi';
export type Track = { file: string; title: string; by: string; seconds: number };
export type Playlist = { id: PlaylistId; name: string; summary: string; tracks: Track[] };

const HOLIZNA = 'HoliznaCC0';
const RANDOM_MIND = 'RandomMind';
const CHOPIN = 'Chopin';

/** Recordings given to the public domain. Where each one comes from is in DEC-05. */
export const PLAYLISTS: Playlist[] = [
  {
    id: 'ambient',
    name: 'Ambient',
    summary: 'Long, slow and spacious.',
    tracks: [
      { file: 'cosmic-waves', title: 'Cosmic Waves', by: HOLIZNA, seconds: 420 },
      { file: 'dreamscape', title: 'DreamScape', by: HOLIZNA, seconds: 420 },
      { file: 'meditation-1', title: 'Meditation 1', by: HOLIZNA, seconds: 420 },
      { file: 'meditation-4', title: 'Meditation 4', by: HOLIZNA, seconds: 420 },
    ],
  },
  {
    id: 'medieval',
    name: 'Medieval',
    summary: 'Taverns, bards and long roads.',
    tracks: [
      { file: 'old-tower-inn', title: 'The Old Tower Inn', by: RANDOM_MIND, seconds: 105 },
      { file: 'exploration', title: 'Exploration', by: RANDOM_MIND, seconds: 236 },
      { file: 'bards-tale', title: 'The Bard’s Tale', by: RANDOM_MIND, seconds: 159 },
      { file: 'harvest-season', title: 'Harvest Season', by: RANDOM_MIND, seconds: 214 },
      { file: 'minstrel-dance', title: 'Minstrel Dance', by: RANDOM_MIND, seconds: 139 },
      { file: 'kings-feast', title: 'King’s Feast', by: RANDOM_MIND, seconds: 130 },
    ],
  },
  {
    id: 'classical',
    name: 'Classical',
    summary: 'Solo piano, Chopin and Bach.',
    tracks: [
      { file: 'nocturne-9-2', title: 'Nocturne, Op. 9 No. 2', by: CHOPIN, seconds: 271 },
      {
        file: 'aria',
        title: 'Aria, Goldberg Variations',
        by: 'Bach, played by Kimiko Ishizaka',
        seconds: 300,
      },
      { file: 'nocturne-27-2', title: 'Nocturne, Op. 27 No. 2', by: CHOPIN, seconds: 378 },
      { file: 'nocturne-72-1', title: 'Nocturne, Op. 72 No. 1', by: CHOPIN, seconds: 273 },
      { file: 'nocturne-9-1', title: 'Nocturne, Op. 9 No. 1', by: CHOPIN, seconds: 337 },
      { file: 'nocturne-55-1', title: 'Nocturne, Op. 55 No. 1', by: CHOPIN, seconds: 317 },
    ],
  },
  {
    id: 'lofi',
    name: 'Lo-fi',
    summary: 'Easy beats, a little worn.',
    tracks: [
      { file: 'morning-coffee', title: 'Morning Coffee', by: HOLIZNA, seconds: 192 },
      { file: 'autumn', title: 'Autumn', by: HOLIZNA, seconds: 170 },
      { file: 'a-little-shade', title: 'A Little Shade', by: HOLIZNA, seconds: 179 },
      { file: 'clouds', title: 'Clouds', by: HOLIZNA, seconds: 230 },
      {
        file: 'everything-you-ever-dreamed',
        title: 'Everything You Ever Dreamed',
        by: HOLIZNA,
        seconds: 220,
      },
      { file: 'something-in-the-air', title: 'Something in the Air', by: HOLIZNA, seconds: 132 },
    ],
  },
];

export const trackUrl = ({ id, tracks }: Playlist, index: number) =>
  `/music/${id}/${tracks[index]!.file}.webm`;
