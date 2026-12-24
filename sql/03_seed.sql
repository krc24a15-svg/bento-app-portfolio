
insert into public.bentos (name, price, image_url, is_available) values
  ('やわらかトンテキ弁当',             400, '/images/a1.jpg', true),
  ('トリプルひれかつ弁当',             400, '/images/a2.jpg', true),
  ('タルタルチキン竜田弁当',           400, '/images/a3.jpg', true),
  ('銀鮭明太弁当',                     400, '/images/a4.jpg', true),
  ('豚のにんにく醤油焼弁当',           400, '/images/b1.jpg', true),
  ('しそ香る鶏もも塩だれ弁当',         400, '/images/b2.jpg', true),
  ('具沢山天丼',                       400, '/images/b3.jpg', true),
  ('カキ＆白身フライ弁当',             400, '/images/b4.jpg', true),
  ('豚生姜焼き弁当',                   400, '/images/c1.jpg', true),
  ('鶏もも唐揚げ弁当',                 400, '/images/c2.jpg', true),
  ('本格中華野菜炒め弁当',             400, '/images/c3.jpg', true),
  ('バラエティのり弁',                 400, '/images/c4.jpg', true),
  ('酢豚弁当',                         400, '/images/d1.jpg', true),
  ('鶏ささみと茄子の味噌仕立て弁当',   400, '/images/d2.jpg', true),
  ('明太メンチカツ弁当',               400, '/images/d3.jpg', true),
  ('だし香る濃口かつ丼',               400, '/images/d4.jpg', true),
  ('夏野菜と豚肉の梅肉ソース和え弁当', 400, '/images/e1.jpg', true),
  ('タルタルチキン竜田弁当',           400, '/images/e2.jpg', true),
  ('ハンバーグ弁当',                   400, '/images/e3.jpg', true),
  ('ぶり照り焼き明太弁当',             400, '/images/e4.jpg', true)
on conflict (image_url) do update set
  name         = excluded.name,
  price        = excluded.price,
  is_available = excluded.is_available;


-- お知らせのサンプル（1件も無いときだけ・初期は非表示）
insert into public.announcements (text, enabled, start_date, end_date)
select 'お弁当予約システムの運用を開始しました。受取は各号館の受取カウンターまで。',
       false, null, null
where not exists (select 1 from public.announcements);
