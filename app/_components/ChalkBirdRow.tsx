import { ChalkFlowerCorner } from './ChalkFlowerCorner';
import { ChalkBirdCorner } from './ChalkBirdCorner';

export function ChalkBirdRow() {
  return (
    <div className="fk-rowwrap" aria-hidden>
      <ChalkFlowerCorner position="rowflower" />
      <ChalkBirdCorner position="row" />
    </div>
  );
}
