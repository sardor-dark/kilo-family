-- Sinash uchun namunaviy mahsulotlar (rasmsiz). FAQAT BIR MARTA ishga tushiring.
-- Keyin admin paneldan o'chirib, o'zingizning mahsulotlaringizni qo'shasiz.

insert into public.categories (name, section)
select v.name, v.section
from (values
  ('Bolalar futbolkalari', 'kids'), ('Bolalar shimlari', 'kids'), ('Bolalar kurtkalari', 'kids'),
  ('Ayollar kiyimi', 'adults'), ('Erkaklar kiyimi', 'adults')
) as v(name, section)
where not exists (select 1 from public.categories c where c.name = v.name);

insert into public.products (category_id, name, description, pricing_type, price_per_kg, discount_percent)
select c.id, v.name, 'Namunaviy mahsulot. Admin paneldan o''zgartiring yoki o''chiring.', 'weight', v.ppk, v.disc
from (values
  ('Bolalar paxta futbolkasi', 'Bolalar futbolkalari', 110000, 0),
  ('Yozgi rangli futbolka', 'Bolalar futbolkalari', 105000, 20),
  ('Bolalar jinsi shimi', 'Bolalar shimlari', 95000, 0),
  ('Sport shim', 'Bolalar shimlari', 90000, 15),
  ('Qishki kurtka', 'Bolalar kurtkalari', 85000, 0),
  ('Ayollar ko''ylagi', 'Ayollar kiyimi', 130000, 0),
  ('Ayollar kofta', 'Ayollar kiyimi', 120000, 30),
  ('Erkaklar futbolkasi', 'Erkaklar kiyimi', 100000, 0),
  ('Erkaklar jinsi', 'Erkaklar kiyimi', 90000, 10)
) as v(name, cat, ppk, disc)
join public.categories c on c.name = v.cat;

insert into public.product_variants (product_id, size, weight_grams, stock)
select p.id, v.size, v.weight, 10
from (values
  ('Bolalar paxta futbolkasi', '2-3 yosh', 150), ('Bolalar paxta futbolkasi', '4-5 yosh', 190), ('Bolalar paxta futbolkasi', '6-7 yosh', 230),
  ('Yozgi rangli futbolka', '2-3 yosh', 140), ('Yozgi rangli futbolka', '4-5 yosh', 180),
  ('Bolalar jinsi shimi', '4-5 yosh', 380), ('Bolalar jinsi shimi', '6-7 yosh', 450), ('Bolalar jinsi shimi', '8-9 yosh', 520),
  ('Sport shim', '4-5 yosh', 260), ('Sport shim', '6-7 yosh', 310),
  ('Qishki kurtka', '4-5 yosh', 700), ('Qishki kurtka', '6-7 yosh', 820), ('Qishki kurtka', '8-9 yosh', 950),
  ('Ayollar ko''ylagi', 'S', 320), ('Ayollar ko''ylagi', 'M', 360), ('Ayollar ko''ylagi', 'L', 400),
  ('Ayollar kofta', 'S', 380), ('Ayollar kofta', 'M', 420), ('Ayollar kofta', 'L', 460),
  ('Erkaklar futbolkasi', 'M', 240), ('Erkaklar futbolkasi', 'L', 270), ('Erkaklar futbolkasi', 'XL', 300),
  ('Erkaklar jinsi', 'M', 650), ('Erkaklar jinsi', 'L', 720), ('Erkaklar jinsi', 'XL', 800)
) as v(pname, size, weight)
join public.products p on p.name = v.pname;
