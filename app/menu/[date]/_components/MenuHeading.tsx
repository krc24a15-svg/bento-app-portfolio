import { ChalkBouquet } from '@/app/_components/ChalkBouquet';

type Props = {
  group: string;
};

export function MenuHeading({ group }: Props) {
  return (
    <div className="board-sech md-headrow md-menuhead" style={{ marginBottom: 6 }}>
      <ChalkBouquet variant="wide" mirrored />

      <h2>
        Menu<b>{group}</b>
      </h2>

      <ChalkBouquet variant="wide" />
    </div>
  );
}
