export interface Bento {
  id: string;
  name: string;
  price: number;
  image: string;
}

// グループごとの弁当データ一覧（写真のA〜Eグループ全20種）
export const bentoData: Record<string, Bento[]> = {
  A: [
    { id: 'a1', name: 'やわらかトンテキ弁当', price: 400, image: '/images/a1.jpg' },
    { id: 'a2', name: 'トリプルひれかつ弁当', price: 400, image: '/images/a2.jpg' },
    { id: 'a3', name: 'タルタルチキン竜田弁当', price: 400, image: '/images/a3.jpg' },
    { id: 'a4', name: '銀鮭明太弁当', price: 400, image: '/images/a4.jpg' },
  ],
  B: [
    { id: 'b1', name: '豚のにんにく醤油焼弁当', price: 400, image: '/images/b1.jpg' },
    { id: 'b2', name: 'しそ香る鶏もも塩だれ弁当', price: 400, image: '/images/b2.jpg' },
    { id: 'b3', name: '具沢山天丼', price: 400, image: '/images/b3.jpg' },
    { id: 'b4', name: 'カキ＆白身フライ弁当', price: 400, image: '/images/b4.jpg' },
  ],
  C: [
    { id: 'c1', name: '豚生姜焼き弁当', price: 400, image: '/images/c1.jpg' },
    { id: 'c2', name: '鶏もも唐揚げ弁当', price: 400, image: '/images/c2.jpg' },
    { id: 'c3', name: '本格中華野菜炒め弁当', price: 400, image: '/images/c3.jpg' },
    { id: 'c4', name: 'バラエティのり弁', price: 400, image: '/images/c4.jpg' },
  ],
  D: [
    { id: 'd1', name: '酢豚弁当', price: 400, image: '/images/d1.jpg' },
    { id: 'd2', name: '鶏ささみと茄子の味噌仕立て弁当', price: 400, image: '/images/d2.jpg' },
    { id: 'd3', name: '明太メンチカツ弁当', price: 400, image: '/images/d3.jpg' },
    { id: 'd4', name: 'だし香る濃口かつ丼', price: 400, image: '/images/d4.jpg' },
  ],
  E: [
    { id: 'e1', name: '夏野菜と豚肉の梅肉ソース和え弁当', price: 400, image: '/images/e1.jpg' },
    { id: 'e2', name: 'タルタルチキン竜田弁当', price: 400, image: '/images/e2.jpg' },
    { id: 'e3', name: 'ハンバーグ弁当', price: 400, image: '/images/e3.jpg' },
    { id: 'e4', name: 'ぶり照り焼き明太弁当', price: 400, image: '/images/e4.jpg' },
  ],
};