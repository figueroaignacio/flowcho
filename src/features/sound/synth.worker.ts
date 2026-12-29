import type { SoundId } from '../workspace/data';
import { RATE, synthesize } from './synth';

export type Loop = { id: SoundId; rate: number; channels: Float32Array<ArrayBuffer>[] };

const scope = self as unknown as {
  onmessage: (event: MessageEvent<SoundId>) => void;
  postMessage: (message: Loop, transfer: Transferable[]) => void;
};

scope.onmessage = ({ data: id }) => {
  const channels = synthesize(id);
  scope.postMessage(
    { id, rate: RATE, channels },
    channels.map((channel) => channel.buffer),
  );
};
