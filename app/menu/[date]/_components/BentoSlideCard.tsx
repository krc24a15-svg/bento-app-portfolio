import { Bento } from '../../_lib/menu';

export function BentoSlideCard({ bento }: { bento: Bento }) {
  return (
    <div className="md-card">
      <div className="ph">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bento.image} alt={bento.name} />
      </div>

      {/* 品名と価格を横に並べる。
          以前は価格を品名の下に置いていたが、カードが縦に伸びるだけで
          右側が空いていた。右の余白に寄せて、1行に収める。 */}
      <div className="md-namerow">
        <h3>{bento.name}</h3>
        <div className="md-price">¥{bento.price.toLocaleString()}</div>
      </div>

      {bento.description && <p className="desc">{bento.description}</p>}
    </div>
  );
}
