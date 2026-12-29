import { cradle, type CradleInput } from './cradle';
import { field, type FieldInput } from './field';
import { fork, type ForkInput } from './fork';
import { lane, type LaneInput } from './lane';
import { MODE_PICTURES } from './modes';
import { room, type RoomInput } from './room';
import { getStage, type Picture, type View } from './stage';
import { year, type YearInput } from './year';

export interface PictureInputs {
  field: FieldInput;
  room: RoomInput;
  deep: undefined;
  creative: undefined;
  light: undefined;
  cradle: CradleInput;
  lane: LaneInput;
  fork: ForkInput;
  year: YearInput;
}
export type PictureName = keyof PictureInputs;

const PICTURES: { [Name in PictureName]: () => Picture<PictureInputs[Name]> } = {
  field,
  room,
  cradle,
  lane,
  fork,
  year,
  ...MODE_PICTURES,
};

/** Draws a picture into a canvas, or returns null when there is no WebGL. */
export function mount<Name extends PictureName>(
  canvas: HTMLCanvasElement,
  name: Name,
  input: PictureInputs[Name],
): View<PictureInputs[Name]> | null {
  const stage = getStage();
  if (!stage) return null;
  const picture = PICTURES[name]();
  if (input) picture.update?.(input);
  return stage.add(canvas, picture);
}
