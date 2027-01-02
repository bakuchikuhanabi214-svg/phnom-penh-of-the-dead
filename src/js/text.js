// 文字（日本語・英語・クメール語）
const D = {
  t1: ['プノンペン・', 'PHNOM PENH', 'ភ្នំពេញ'], t2: ['オブ・ザ・', 'OF THE', 'ក្រុង'], t3: ['デッド', 'DEAD', 'ខ្មោចឆៅ'],
  
  load: ['読み込み中', 'Loading', 'កំពុងផ្ទុក'], best: ['最高得点', 'Best', 'ពិន្ទុខ្ពស់បំផុត'],
  
  
  ch: ['第{n}章', 'Chapter {n}', 'ជំពូក {n}'],
  
  
  
  
  
  
  reload: ['リロード', 'Reload', 'បញ្ចូលគ្រាប់'], lost: ['間に合わなかった', 'Too late', 'យឺតពេល'], 
  yes: ['続ける（残り{n}回）', 'Continue ({n} left)', 'បន្ត (នៅសល់ {n})'], quit: ['タイトルへ', 'Title', 'ទំព័រដើម'], over: ['夜は、明けなかった。', 'Morning never came.', 'ព្រឹកមិនបានមកដល់ទេ។'],
  clear: ['突破', 'Cleared', 'ឆ្លងកាត់'], acc: ['命中率', 'Accuracy', 'ភាពត្រឹមត្រូវ'], heads: ['頭に命中', 'Head shots', 'ចំក្បាល'], saved: ['助けた人', 'Rescued', 'បានសង្គ្រោះ'], combo: ['最大コンボ', 'Best combo', 'ខុមបូខ្ពស់បំផុត'], score: ['得点', 'Score', 'ពិន្ទុ'],
  next: ['次の章へ', 'Next chapter', 'ជំពូកបន្ទាប់'], pause: ['一時停止', 'Paused', 'ផ្អាក'], resume: ['もどる', 'Resume', 'បន្ត'], retry: ['この章をやり直す', 'Restart chapter', 'ចាប់ផ្ដើមជំពូកឡើងវិញ'],
  dawn: ['夜明けを見る', 'See the sunrise', 'មើលព្រះអាទិត្យរះ'],
  end: ['夜が、明けた。', 'The sun came up.', 'ព្រះអាទិត្យរះហើយ។'], end2: ['トンレサップ川から、最初の船が来る。席がひとつ、空いている。', 'The first boat comes down the Tonle Sap. One seat is empty.', 'ទូកដំបូងមកតាមទន្លេសាប។ មានកៅអីមួយនៅទំនេរ។'], newbest: ['記録更新', 'New best', 'កំណត់ត្រាថ្មី'],
  err: ['読み込めませんでした。通信を確認して、もう一度お試しください。', 'Could not load. Check your connection and try again.', 'មិនអាចផ្ទុកបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្ដងទៀត។'], again: ['もう一度', 'Try again', 'ម្ដងទៀត'],
  sub: ['灯りの消えた街を、妹のいる川まで。', 'Through the dead city, to my sister at the river.', 'ឆ្លងកាត់ទីក្រុងងងឹត ទៅរកប្អូនស្រីនៅមាត់ទន្លេ។'],
  start: ['夜へ', 'Enter', 'ចូល'],
  how: ['画面をなぞって狙い、右下で撃つ。足を撃てば、はって来る。', 'Swipe to aim. Fire with the button. Shoot the legs and they crawl.', 'អូសដើម្បីតម្រង់ ចុចប៊ូតុងដើម្បីបាញ់'],
  howm: ['マウスで狙い、クリックで撃つ。Rでリロード、Qで振り向く。', 'Mouse to aim, click to fire, R to reload, Q to turn.', 'ប្រើម៉ៅស៍តម្រង់ ចុចដើម្បីបាញ់ R បញ្ចូលគ្រាប់ Q បែរក្រោយ'],
  c0: ['路地裏', 'The Alley', 'ច្រកតូច'],
  c1: ['屋台通り', 'Food Stall Street', 'ផ្លូវតូបអាហារ'],
  c2: ['独立記念塔への道', 'Road to the Monument', 'ផ្លូវទៅវិមានឯករាជ្យ'],
  c3: ['高層ビル街', 'The Towers', 'តំបន់អគារខ្ពស់'],
  c4: ['リバーサイド', 'Riverside', 'មាត់ទន្លេ'],
  s0: ['停電から三時間。今夜は、妹ソピアの結婚式だった。', 'Three hours since the blackout. Tonight was my sister Sophea’s wedding.', 'ដាច់ភ្លើងបីម៉ោងហើយ។ យប់នេះជាមង្គលការរបស់សុភា ប្អូនស្រីខ្ញុំ។'],
  s1: ['式の料理を頼んだ店は、この通りにある。', 'The place that cooked for the wedding is on this street.', 'ហាងដែលធ្វើម្ហូបការ នៅលើផ្លូវនេះ។'],
  s2: ['大通りなら助かると、みんなが思っていた。', 'Everyone thought the boulevard would be safe.', 'គ្រប់គ្នាគិតថា មហាវិថីមានសុវត្ថិភាព។'],
  s3: ['建設の止まったビルに、まだ人影がある。', 'Work stopped on the tower. There are still figures inside.', 'អគារឈប់សាងសង់ហើយ ប៉ុន្តែនៅមានស្រមោលមនុស្ស។'],
  s4: ['式場は、この川沿いにある。朝まで、もうすこし。', 'The wedding hall is here, by the river. Not long until morning.', 'សាលមង្គលការនៅមាត់ទន្លេនេះ។ ជិតភ្លឺហើយ។'],
  dark: ['灯りが、消えた。', 'The light is gone.', 'ភ្លើងរលត់ហើយ។'],
  tuk: ['投げる前に、撃て', 'Shoot before he throws it', 'បាញ់មុនវាគប់'],
  weak: ['脈打つ所を狙え', 'Aim for what is beating', 'តម្រង់កន្លែងដែលលោត'],
  hear: ['音のするほうを向け', 'Turn toward the sound', 'បែរទៅរកសំឡេង'],
  help: ['「助けて」', '“Help me”', '«ជួយផង»'],
  thx: ['「……ありがとう」', '“…Thank you”', '«អរគុណ»'],
  shotgun: ['散弾銃', 'Shotgun', 'កាំភ្លើងគ្រាប់រាយ'],
  life: ['傷を手当てした', 'Wounds dressed', 'បានរុំរបួស'],
  cont: ['まだ、立てるか。', 'Can you still stand?', 'នៅក្រោកឈរបានទេ?'],
  sens: ['視点の速さ', 'Look speed', 'ល្បឿនមើល'],
  fire: ['撃つ', 'Fire', 'បាញ់'],
  mw: ['本編', 'Story', 'រឿង'], mr: ['逃走', 'Escape', 'រត់គេច'], p1: ['ひとり', 'Solo', 'ម្នាក់ឯង'], ward: ['名前・キャラ・衣装', 'Name, character, outfit', 'ឈ្មោះ តួអង្គ សម្លៀកបំពាក់'], wrand: ['おまかせ', 'Surprise me', 'ចៃដន្យ'], wok: ['これで行く', 'Done', 'រួចរាល់'], you: ['あなた', 'You', 'អ្នក'], cat0: ['正月・和風', 'Japan', 'ជប៉ុន'], cat1: ['クリスマス・ハロウィン', 'Christmas and Halloween', 'ណូអែល និងហាឡូវីន'], cat2: ['カンボジア', 'Cambodia', 'កម្ពុជា'], cat3: ['仕事', 'Jobs', 'ការងារ'], cat4: ['いろいろ', 'More', 'ផ្សេងៗ'], w0: ['レオ', 'Leo', 'លីអូ'], w1: ['メイ', 'Mei', 'ម៉ី'], w2: ['ケン', 'Ken', 'ខេន'], w3: ['リナ', 'Rina', 'រីណា'], w4: ['ダラ', 'Dara', 'តារា'], w5: ['ソフィ', 'Sophie', 'សូហ្វី'], w6: ['ジョー', 'Joe', 'ចូ'], w7: ['エマ', 'Emma', 'អេម៉ា'], o_none: ['普段着', 'Everyday', 'សម្លៀកបំពាក់ធម្មតា'], o_hakama: ['紋付はかま', 'Montsuki hakama', 'ហាកាម៉ា'], o_furisode: ['振袖', 'Furisode', 'គីម៉ូណូ'], o_miko: ['巫女', 'Shrine maiden', 'មីកូ'], o_happi: ['祭りはっぴ', 'Festival happi', 'ហាប់ពី'], o_ninja: ['忍者', 'Ninja', 'និនចា'], o_samurai: ['武者よろい', 'Samurai armour', 'សាមូរ៉ៃ'], o_santa: ['サンタ', 'Santa', 'សាន់តា'], o_deer: ['トナカイ', 'Reindeer', 'រ៉ែនឌៀ'], o_tree: ['ツリー', 'Christmas tree', 'ដើមណូអែល'], o_pumpkin: ['かぼちゃ頭', 'Pumpkin head', 'ក្បាលល្ពៅ'], o_bones: ['がいこつ', 'Skeleton', 'គ្រោងឆ្អឹង'], o_witch: ['魔女', 'Witch', 'មេធ្មប់'], o_krama: ['クロマー', 'Krama', 'ក្រមា'], o_songkran: ['水かけ祭り', 'New Year shirt', 'ចូលឆ្នាំខ្មែរ'], o_police: ['警官', 'Police', 'ប៉ូលិស'], o_chef: ['コック', 'Chef', 'ចុងភៅ'], o_astro: ['宇宙飛行士', 'Astronaut', 'អវកាសយានិក'], o_hazmat: ['防護服', 'Hazmat suit', 'ឈុតការពារ'], o_army: ['迷彩服', 'Soldier', 'ទាហាន'], o_tiger: ['トラ着ぐるみ', 'Tiger suit', 'ខ្លា'], o_rabbit: ['血まみれウサギ', 'Bloody rabbit', 'ទន្សាយឈាម'], o_gakuran: ['学ラン', 'School uniform', 'ឯកសណ្ឋានសិស្ស'], o_soccer: ['サッカー', 'Football kit', 'បាល់ទាត់'], o_tux: ['タキシード', 'Tuxedo', 'អាវធំ'], o_mummy: ['ミイラ', 'Mummy', 'ម៉ាំមី'], o_hero: ['ヒーロー', 'Hero', 'វីរបុរស'], o_king: ['王様', 'King', 'ស្តេច'], o_pirate: ['海賊', 'Pirate', 'ចោរសមុទ្រ'], lrnd: ['知らない人と遊ぶ', 'Play with strangers', 'លេងជាមួយអ្នកដទៃ'], rconn: ['空いている部屋をさがしています…', 'Looking for a room…', 'កំពុងរកបន្ទប់…'], ralone: ['仲間をさがしています。だれも来なければ、{n}秒後にひとりで出発。途中からでも合流できます。', 'Looking for players. If nobody comes, you leave alone in {n}s. Others can still join on the way.', 'កំពុងរកអ្នកលេង។ បើគ្មានអ្នកមក អ្នកចេញដំណើរម្នាក់ឯងក្នុង {n} វិនាទី។'], rgo: ['あと{n}秒で出発。', 'Leaving in {n}s.', 'ចេញដំណើរក្នុង {n} វិនាទី។'], rnow: ['すぐ出発', 'Leave now', 'ចេញឥឡូវ'], rquit: ['やめる', 'Cancel', 'បោះបង់'], ropen: ['途中参加を受付中', 'Open for players', 'ចាំអ្នកចូលរួម'], rjoin: ['{n} が合流した。', '{n} joined.', '{n} បានចូលរួម។'], rguest: ['部屋に入っています…', 'Joining…', 'កំពុងចូល…'], ronly: ['逃走モードだけ。すぐ出発します。', 'Escape mode only. No waiting.', 'តែរបៀបរត់គេចប៉ុណ្ណោះ។'], p2: ['みんなで', 'Co-op', 'ជាក្រុម'], b2: ['ふたり', 'Two', 'ពីរនាក់'], b3: ['3〜4人', '3–4', '៣–៤នាក់'],
  rt0: ['ノロドム大通り', 'Norodom Boulevard', 'មហាវិថីព្រះនរោត្តម'], rs0: ['ワットプノンから独立記念塔へ、二キロ半。荷台から撃ち続けろ。', 'Two and a half kilometres, Wat Phnom to the Independence Monument. Keep firing from the back.', 'ពីវត្តភ្នំទៅវិមានឯករាជ្យ ចម្ងាយ២គីឡូកន្លះ។ បាញ់ពីក្រោយរថយន្តកុំឈប់។'],
  rt1: ['シソワット河岸', 'Sisowath Quay', 'ព្រះស៊ីសុវត្ថិ មាត់ទន្លេ'], rs1: ['川沿いを、夜市から王宮の前まで。バイクの音が、近づいてくる。', 'Along the river, from the night market to the Royal Palace. Engines are closing in.', 'តាមមាត់ទន្លេ ពីផ្សាររាត្រីទៅមុខព្រះបរមរាជវាំង។ សំឡេងម៉ូតូកំពុងខិតជិត។'], rb0: ['大通り', 'Norodom', 'នរោត្តម'], rb1: ['河岸', 'Quay', 'មាត់ទន្លេ'], pal: ['王宮の屋根が見えてきた。', 'The palace roofs are in sight.', 'ឃើញដំបូលព្រះបរមរាជវាំងហើយ។'], moto: ['バイクで追ってくる。', 'They are riding after you.', 'ពួកវាជិះម៉ូតូតាមមក។'], tuks: ['トゥクトゥクが来る。運転手を撃て。', 'A tuk-tuk. Shoot the driver.', 'រ៉ឺម៉កមកហើយ។ បាញ់អ្នកបើក។'], crate: ['光る箱を撃つと、武器が手に入る。', 'Shoot the glowing crate to take the weapon.', 'បាញ់ប្រអប់ភ្លឺដើម្បីយកអាវុធ។'], w_sg: ['散弾銃', 'Shotgun', 'កាំភ្លើងគ្រាប់ប្រាយ'], w_lmg: ['機関銃', 'Machine gun', 'កាំភ្លើងយន្ត'], w_rl: ['ロケット砲', 'Rocket launcher', 'កាំភ្លើងបាញ់រ៉ុក្កែត'],
  rh: ['撃つボタンを押し続けて連射。赤いボンベは爆発する。', 'Hold the button to keep firing. Red gas bottles explode.', 'ចុចប៊ូតុងឱ្យជាប់ដើម្បីបាញ់ជាប់ៗ។ ធុងហ្គាសក្រហមផ្ទុះបាន។'], rhm: ['左ボタンを押し続けて連射。赤いボンベは爆発する。', 'Hold the left button to keep firing. Red gas bottles explode.', 'ចុចម៉ៅស៍ឆ្វេងឱ្យជាប់ដើម្បីបាញ់។ ធុងហ្គាសក្រហមផ្ទុះបាន។'],
  stall: ['エンジンが、止まりかけている。', 'The engine is choking.', 'ម៉ាស៊ីនជិតរលត់ហើយ។'], run: ['かかった。', 'It caught.', 'ដំណើរការវិញហើយ។'], giant: ['大きいのが来る。頭を撃て。', 'A big one. Shoot the head.', 'មានអាធំមក។ បាញ់ក្បាល។'], mon: ['独立記念塔が見えてきた。', 'The Independence Monument is ahead.', 'វិមានឯករាជ្យនៅខាងមុខ។'],
  f0: ['ノロドム大通りの終わりに、朝が来ていた。', 'At the end of Norodom Boulevard, it was morning.', 'នៅចុងមហាវិថីព្រះនរោត្តម ព្រឹកបានមកដល់។'], f1: ['川の向こうから、朝が来た。', 'Morning came from across the river.', 'ព្រឹកបានមកពីត្រើយម្ខាងទន្លេ។'], skip: ['飛ばす', 'Skip', 'រំលង'],
  rc: ['逃げ切った', 'Escaped', 'រត់រួចហើយ'], kills: ['倒した数', 'Killed', 'ចំនួនសម្លាប់'], most: ['これまでの最多', 'Your best', 'ច្រើនបំផុត'],
  downed: ['倒れた。仲間が手当てに来る。', 'You are down. Help is coming.', 'អ្នកដួលហើយ។ ដៃគូកំពុងមកជួយ។'], up: ['立て。', 'Get up.', 'ក្រោកឡើង។'], lostp: ['接続が切れた', 'Disconnected', 'ដាច់ការតភ្ជាប់'], left: ['仲間がひとり抜けた。', 'A partner is gone.', 'ដៃគូម្នាក់បានចាកចេញ។'], waitp: ['仲間を待っている', 'Waiting for the others', 'កំពុងរង់ចាំដៃគូ'], waith: ['部屋を作った人が始めるのを待っています。', 'Waiting for the host to start.', 'រង់ចាំម្ចាស់បន្ទប់ចាប់ផ្តើម។'], lsw: ['本編を始める', 'Start Story', 'ចាប់ផ្តើមរឿង'], lsr: ['逃走を始める', 'Start Escape', 'ចាប់ផ្តើមរត់គេច'], lk: ['招待リンクを送る', 'Send invite link', 'ផ្ញើតំណអញ្ជើញ'], copied: ['コピーしました', 'Copied', 'បានចម្លង'], waitb: ['開始待ち', 'Waiting', 'កំពុងរង់ចាំ'], partner: ['仲間', 'Crew', 'ដៃគូ'],
  lt: ['みんなで', 'Co-op', 'លេងជាក្រុម'], lcnt: ['いま{n}人。', '{n} here. ', 'មាន {n} នាក់។ '], lmax: ['この部屋は4人でいっぱいです。', 'This room is full (4 players).', 'បន្ទប់នេះពេញហើយ (៤នាក់)។'], two: ['本編は2人までです。3人以上のときは「逃走」を選んでください。', 'Story is for two. With three or more, choose Escape.', 'រឿងលេងបានតែ២នាក់។ បើ៣នាក់ឡើងទៅ សូមជ្រើសរត់គេច។'], l0: ['逃走は4人まで、本編は2人まで。ひとりが部屋を作り、ほかの人が4けたの番号を入れる。', 'Escape: up to four. Story: two. One makes a room, the others enter its four digits.', 'រត់គេច៖ រហូតដល់៤នាក់។ រឿង៖ ២នាក់។ ម្នាក់បង្កើតបន្ទប់ អ្នកផ្សេងបញ្ចូលលេខ៤ខ្ទង់។'], lmk: ['部屋を作る', 'Make a room', 'បង្កើតបន្ទប់'], lcode: ['4けたの番号', 'Four digits', 'លេខ៤ខ្ទង់'], lin: ['入る', 'Join', 'ចូល'], lx: ['部屋を出る', 'Leave the room', 'ចេញពីបន្ទប់'], bk: ['もどる', 'Back', 'ត្រឡប់'], pickgo: ['モードを選んで始める', 'Pick a mode and start', 'ជ្រើសរើស ហើយចាប់ផ្តើម'],
  lnode: ['道の先を読み込み中…', 'Loading the road ahead…', 'កំពុងផ្ទុកផ្លូវខាងមុខ…'],
  lweb: ['いっしょに遊ぶモードは、Claudeの中では使えません。全員、下のページをブラウザで開いてください。', 'Co-op does not work inside Claude. Everyone, open this page in a browser.', 'របៀបពីរនាក់មិនដំណើរការក្នុង Claude ទេ។ សូមបើកទំព័រខាងក្រោមក្នុងកម្មវិធីរុករក។'],
  lwait: ['仲間に番号かリンクを送ってください。入ってくると、ここに開始ボタンが出ます。', 'Send your partner the number or the link. The start buttons appear here once they join.', 'ផ្ញើលេខ ឬតំណទៅដៃគូ។ ប៊ូតុងចាប់ផ្តើមនឹងបង្ហាញនៅទីនេះ។'], lwaits: ['仲間を待っています', 'Waiting for the others', 'កំពុងរង់ចាំដៃគូ'], lfind: ['部屋を探しています。番号が合っているか、部屋を作った人がこのゲームを開いているか確認してください。', 'Looking for the room. Check the number, and that your partner has the game open.', 'កំពុងស្វែងរកបន្ទប់។ សូមពិនិត្យលេខ និងឱ្យដៃគូបើកហ្គេម។'], lready: ['そろったら始めてください。逃走は4人まで入れます。', 'Start when everyone is in. Escape takes up to four.', 'ចាប់ផ្តើមពេលគ្រប់គ្នាមកដល់។ រត់គេចលេងបានដល់៤នាក់។'], lfull: ['この番号は、ほかの人が作った部屋と重なっています。作り直してください。', 'That number is taken. Make another room.', 'លេខនេះមានគេប្រើហើយ។ សូមបង្កើតថ្មី។'], lconn: ['つないでいます', 'Connecting', 'កំពុងភ្ជាប់'], lno: ['つながりませんでした。dead.emojiclash.com を全員で開いて試してください。', 'Could not connect. Everyone open dead.emojiclash.com and try again.', 'មិនអាចភ្ជាប់បានទេ។ សូមបើក dead.emojiclash.com ទាំងពីរនាក់ ហើយសាកម្តងទៀត។'], l4: ['番号は4けたの数字です。', 'The number has four digits.', 'លេខត្រូវមាន៤ខ្ទង់។'],
  pick: ['何を持って行く。', 'What do you take with you?', 'តើអ្នកយកអ្វីទៅជាមួយ?'], lucky: ['まだ、死ねない。', 'Not yet.', 'មិនទាន់ស្លាប់ទេ។'],
  k_dmg: ['重い弾', 'Heavy rounds', 'គ្រាប់ធ្ងន់'], d_dmg: ['銃の威力が上がる', 'Shots hit harder', 'បាញ់ខ្លាំងជាងមុន'],
  k_mag: ['長い弾倉', 'Long magazine', 'បំពង់គ្រាប់វែង'], d_mag: ['込められる弾が4発増える', '4 more rounds per magazine', 'បន្ថែម៤គ្រាប់ក្នុងមួយបំពង់'],
  k_load: ['慣れた手つき', 'Steady hands', 'ដៃស្ទាត់'], d_load: ['弾を早く込められる', 'Reload faster', 'បញ្ចូលគ្រាប់លឿនជាងមុន'],
  k_life: ['しぶとさ', 'Endurance', 'ភាពធន់'], d_life: ['体力の上限が1増え、2回復する', 'Max health +1, heal 2', 'ឈាមអតិបរមា +1 និងស្ដារ ២'],
  k_push: ['突き放す', 'Stopping power', 'រុញច្រាន'], d_push: ['撃った敵を押し戻す', 'Shots push them back', 'គ្រាប់រុញសត្រូវថយក្រោយ'],
  k_blood: ['返り血', 'Bloodied', 'ឈាមខ្ទាត'], d_blood: ['倒し続けると体力が戻る', 'Kills restore health over time', 'សម្លាប់បន្តបន្ទាប់ដើម្បីស្ដារឈាម'],
  k_pierce: ['貫く弾', 'Piercing rounds', 'គ្រាប់ទម្លុះ'], d_pierce: ['弾が後ろの敵にも届く', 'Shots pass through to the next one', 'គ្រាប់ទម្លុះដល់សត្រូវខាងក្រោយ'],
  k_head: ['急所', 'Dead centre', 'ចំណុចស្លាប់'], d_head: ['頭に当てれば弾が減らない', 'Head shots cost no ammo', 'បាញ់ចំក្បាលមិនអស់គ្រាប់'],
  k_luck: ['悪運', 'Devil’s luck', 'សំណាងអាក្រក់'], d_luck: ['一章に一度だけ、致命傷を耐える', 'Survive one fatal blow per chapter', 'រួចពីការវាយស្លាប់ម្តងក្នុងមួយជំពូក'],
  k_heal: ['傷を縛る', 'Bind the wounds', 'រុំរបួស'], d_heal: ['体力がすべて戻る', 'Restore all health', 'ស្ដារឈាមពេញ'],
  k_shell: ['散弾の箱', 'Box of shells', 'ប្រអប់គ្រាប់ប្រាយ'], d_shell: ['散弾銃を8発撃てる', '8 shotgun shells', 'គ្រាប់ប្រាយ ៨'],
  sis: ['ソピア', 'Sophea', 'សុភា'], mybest: ['自己最高', 'Your best', 'ពិន្ទុខ្ពស់របស់អ្នក'], rank: ['ランキング', 'Rankings', 'តារាងពិន្ទុ'], place: ['全体で {n}位（{a}人中）', 'No. {n} of {a}', 'លេខ {n} ក្នុង {a} នាក់'], sending: ['通信中…', 'Connecting…', 'កំពុងភ្ជាប់…'], nosend: ['送れませんでした。もう一度押してください。', 'Could not send. Try again.', 'ផ្ញើមិនបានទេ។ សូមព្យាយាមម្ដងទៀត។'], badname: ['その名前は使えません。', 'That name cannot be used.', 'មិនអាចប្រើឈ្មោះនេះបានទេ។'], noboard: ['ランキングを読み込めませんでした。', 'Could not load the rankings.', 'មិនអាចផ្ទុកតារាងពិន្ទុបានទេ។'], notyet: ['あなたの記録は、まだありません。', 'You have no record here yet.', 'អ្នកមិនទាន់មានកំណត់ត្រាទេ។'], nobody: ['まだ、だれもいません。', 'No one yet.', 'មិនទាន់មាននរណាទេ។'], nameq: ['ランキングに出す名前（12文字まで）', 'Name for the rankings (up to 12 characters)', 'ឈ្មោះក្នុងតារាងពិន្ទុ (រហូតដល់ ១២ តួ)'], nameph: ['名前（12文字まで）', 'Name (up to 12)', 'ឈ្មោះ (រហូតដល់ ១២)'], nameb: ['ランキングに載せる', 'Post my score', 'ដាក់ពិន្ទុ'], rename: ['名前を変える', 'Change name', 'ប្ដូរឈ្មោះ'], ran: ['走った距離', 'Distance', 'ចម្ងាយ'], rx: ['力尽きた', 'Overrun', 'អស់កម្លាំង'], bkk: ['閉じる', 'Close', 'បិទ'],
  back: ['うしろ', 'Behind', 'ខាងក្រោយ'],
};
export const LANGS = ['ja', 'en', 'km'];
let L = 0;
try { const s = localStorage.getItem('ppd-lang'); L = Math.max(0, LANGS.indexOf(s || navigator.language.slice(0, 2))); if (!s && LANGS.indexOf(navigator.language.slice(0, 2)) < 0) L = 1; } catch {}
export const lang = () => L;
export const tx = (k, n) => (D[k] ? D[k][L] : k).replace('{n}', n);
export function setLang(i) { L = i; try { localStorage.setItem('ppd-lang', LANGS[i]); } catch {} apply(); }
export function apply() { document.documentElement.lang = LANGS[L]; document.querySelectorAll('[data-t]').forEach(e => e.textContent = tx(e.dataset.t)); document.querySelectorAll('[data-p]').forEach(e => e.placeholder = tx(e.dataset.p)); document.querySelectorAll('#lang button').forEach((b, i) => b.setAttribute('aria-pressed', i === L)); }
