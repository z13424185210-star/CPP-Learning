/** Fixed chapter API. Design coordinates are always 1920 × 1080. */
export interface ChapterProps {
  step: number;
  replayKey: number;
  onStepChange?: (step: number) => void;
}
