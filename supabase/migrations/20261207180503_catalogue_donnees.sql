-- Données du catalogue, générées par `npm run catalogue:base` (scripts/catalogue/vers-base.ts).
-- Ne pas modifier à la main : relancer le script après avoir changé le catalogue.
-- 71 morceaux, 10 thèmes.

-- Thèmes connus (THEMES de packages/shared).
insert into public.catalogue_themes (id) values
  ('tous-styles'),
  ('films'),
  ('dessins-animes'),
  ('decennie-1970'),
  ('decennie-1980'),
  ('decennie-1990'),
  ('decennie-2000'),
  ('decennie-2010'),
  ('decennie-2020'),
  ('style-rock')
on conflict (id) do nothing;

delete from public.catalogue_themes
where id <> all (array['tous-styles', 'films', 'dessins-animes', 'decennie-1970', 'decennie-1980', 'decennie-1990', 'decennie-2000', 'decennie-2010', 'decennie-2020', 'style-rock']::text[]);

-- Morceaux : ajoutés, ou mis à jour s'ils existent déjà.
insert into public.tracks (deezer_id, titre, artiste, annee, themes, youtube_id) values
  (576431, 'Eye of the Tiger', 'Survivor', 1982, array['films']::text[], null),
  (139138743, 'Stayin’ Alive', 'Bee Gees', 1977, array['films']::text[], null),
  (14552280, 'My Heart Will Go On', 'Céline Dion', 1997, array['films']::text[], null),
  (7675403, 'I Will Always Love You', 'Whitney Houston', 1992, array['films']::text[], null),
  (7675055, 'Take My Breath Away', 'Berlin', 1986, array['films']::text[], null),
  (969252, 'Ghostbusters', 'Ray Parker Jr.', 1984, array['films']::text[], null),
  (93592720, '(I’ve Had) The Time of My Life', 'Bill Medley & Jennifer Warnes', 1987, array['films']::text[], null),
  (62419007, 'Flashdance… What a Feeling', 'Irene Cara', 1983, array['films']::text[], null),
  (134012978, 'Footloose', 'Kenny Loggins', 1984, array['films']::text[], null),
  (3158150, 'Don’t You (Forget About Me)', 'Simple Minds', 1985, array['films']::text[], null),
  (82715364, 'Skyfall', 'Adele', 2012, array['films']::text[], null),
  (1109731, 'Lose Yourself', 'Eminem', 2002, array['films']::text[], null),
  (561856742, 'Shallow', 'Lady Gaga & Bradley Cooper', 2018, array['films']::text[], null),
  (8134110, 'Les Chevaliers du Zodiaque', 'Bernard Minet', 1988, array['dessins-animes']::text[], null),
  (77387395, 'Goldorak', 'Noam', 1978, array['dessins-animes']::text[], null),
  (81670594, 'Les Mystérieuses Cités d’or', 'Jacques Cardona', 1983, array['dessins-animes']::text[], null),
  (81670580, 'Inspecteur Gadget', 'Jacques Cardona', 1983, array['dessins-animes']::text[], null),
  (97642098, 'Dragon Ball Z', 'Bernard Minet', 1990, array['dessins-animes']::text[], null),
  (3117858, 'L’histoire de la vie', 'Debbie Davis', 1994, array['dessins-animes']::text[], null),
  (130861654, 'Candy', 'Dorothée', 1983, array['dessins-animes']::text[], null),
  (38892081, 'Albator 78', 'Éric Charden', 1980, array['dessins-animes']::text[], null),
  (81670602, 'Ulysse 31', 'Lionel Leroy', 1981, array['dessins-animes']::text[], null),
  (4588774, 'Sous l’océan', 'Henri Salvador', 1990, array['dessins-animes']::text[], null),
  (4588779, 'Ce rêve bleu', 'Karine Costa & Paul Manoury', 1992, array['dessins-animes']::text[], null),
  (72427143, 'Libérée, délivrée', 'Anaïs Delva', 2013, array['dessins-animes']::text[], null),
  (60840057, 'Smoke on the Water', 'Deep Purple', 1972, array['style-rock']::text[], null),
  (88003859, 'Stairway to Heaven', 'Led Zeppelin', 1971, array['style-rock']::text[], null),
  (92719900, 'Highway to Hell', 'AC/DC', 1979, array['style-rock']::text[], null),
  (116914094, 'Another Brick in the Wall (Part 2)', 'Pink Floyd', 1979, array['style-rock']::text[], null),
  (69962764, 'Should I Stay or Should I Go', 'The Clash', 1982, array['style-rock']::text[], null),
  (538660022, 'Livin’ on a Prayer', 'Bon Jovi', 1986, array['style-rock']::text[], null),
  (518458172, 'Sweet Child O’ Mine', 'Guns N’ Roses', 1987, array['style-rock']::text[], null),
  (1483825212, 'Enter Sandman', 'Metallica', 1991, array['style-rock']::text[], null),
  (952788, 'Zombie', 'The Cranberries', 1994, array['style-rock']::text[], null),
  (985745702, 'Wonderwall', 'Oasis', 1995, array['style-rock']::text[], null),
  (676183, 'In the End', 'Linkin Park', 2000, array['style-rock']::text[], null),
  (953097, 'Mr. Brightside', 'The Killers', 2004, array['style-rock']::text[], null),
  (70322130, 'Do I Wanna Know?', 'Arctic Monkeys', 2013, array['style-rock']::text[], null),
  (1279728532, 'I Wanna Be Your Slave', 'Måneskin', 2021, array['style-rock']::text[], null),
  (4091937401, 'Bohemian Rhapsody', 'Queen', 1975, array['style-rock']::text[], null),
  (884025, 'Dancing Queen', 'ABBA', 1976, array[]::text[], null),
  (426703682, 'Hotel California', 'Eagles', 1977, array['style-rock']::text[], null),
  (72060062, 'Le Freak', 'Chic', 1978, array[]::text[], null),
  (793796, 'Alexandrie Alexandra', 'Claude François', 1977, array[]::text[], null),
  (831313, 'Billie Jean', 'Michael Jackson', 1982, array[]::text[], null),
  (664107, 'Take On Me', 'a-ha', 1985, array[]::text[], null),
  (1079668, 'Africa', 'Toto', 1982, array[]::text[], null),
  (4108057, 'Les Démons de minuit', 'Images', 1986, array[]::text[], null),
  (13791930, 'Smells Like Teen Spirit', 'Nirvana', 1991, array['style-rock']::text[], null),
  (3133738, 'Wannabe', 'Spice Girls', 1996, array[]::text[], null),
  (3129775, 'Around the World', 'Daft Punk', 1997, array[]::text[], null),
  (921379, 'Allumer le feu', 'Johnny Hallyday', 1998, array[]::text[], null),
  (609244, 'Crazy in Love', 'Beyoncé', 2003, array[]::text[], null),
  (628266, 'Hey Ya!', 'OutKast', 2003, array[]::text[], null),
  (1153182282, 'Seven Nation Army', 'The White Stripes', 2003, array['style-rock']::text[], null),
  (6297555, 'Alors on danse', 'Stromae', 2009, array[]::text[], null),
  (15391618, 'Toxic', 'Britney Spears', 2003, array[]::text[], null),
  (2176852, 'Rehab', 'Amy Winehouse', 2006, array[]::text[], null),
  (925106, 'Umbrella', 'Rihanna', 2007, array[]::text[], null),
  (4601933, 'Bad Romance', 'Lady Gaga', 2009, array[]::text[], null),
  (8086126, 'Rolling in the Deep', 'Adele', 2010, array[]::text[], null),
  (701326562, 'Happy', 'Pharrell Williams', 2013, array[]::text[], null),
  (74427067, 'Dernière danse', 'Indila', 2013, array[]::text[], null),
  (908604612, 'Blinding Lights', 'The Weeknd', 2019, array[]::text[], null),
  (66609426, 'Get Lucky', 'Daft Punk', 2013, array[]::text[], null),
  (92734438, 'Uptown Funk', 'Mark Ronson & Bruno Mars', 2014, array[]::text[], null),
  (623698142, 'Despacito', 'Luis Fonsi', 2017, array[]::text[], null),
  (1124841682, 'Levitating', 'Dua Lipa', 2020, array[]::text[], null),
  (1409072752, 'Bad Habits', 'Ed Sheeran', 2021, array[]::text[], null),
  (1703487577, 'As It Was', 'Harry Styles', 2022, array[]::text[], null),
  (2105158337, 'Flowers', 'Miley Cyrus', 2023, array[]::text[], null)
on conflict (deezer_id) do update set
  titre = excluded.titre,
  artiste = excluded.artiste,
  annee = excluded.annee,
  themes = excluded.themes,
  youtube_id = excluded.youtube_id,
  actif = true
where (tracks.titre, tracks.artiste, tracks.annee, tracks.themes, tracks.youtube_id, tracks.actif)
  is distinct from (excluded.titre, excluded.artiste, excluded.annee, excluded.themes, excluded.youtube_id, true);

-- Morceaux retirés de la liste : désactivés (jamais effacés).
update public.tracks
set actif = false
where actif and deezer_id <> all (array[576431, 139138743, 14552280, 7675403, 7675055, 969252, 93592720, 62419007, 134012978, 3158150, 82715364, 1109731, 561856742, 8134110, 77387395, 81670594, 81670580, 97642098, 3117858, 130861654, 38892081, 81670602, 4588774, 4588779, 72427143, 60840057, 88003859, 92719900, 116914094, 69962764, 538660022, 518458172, 1483825212, 952788, 985745702, 676183, 953097, 70322130, 1279728532, 4091937401, 884025, 426703682, 72060062, 793796, 831313, 664107, 1079668, 4108057, 13791930, 3133738, 3129775, 921379, 609244, 628266, 1153182282, 6297555, 15391618, 2176852, 925106, 4601933, 8086126, 701326562, 74427067, 908604612, 66609426, 92734438, 623698142, 1124841682, 1409072752, 1703487577, 2105158337]::bigint[]);
