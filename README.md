# Little Moory Xmas

給手機用的聖誕樹小網站。首頁是「DRESS UP YOUR TREE」紅底主視覺（星星會慢慢閃，標題一個詞一個詞跳出來，兩隻狗狗從左右兩邊跑進來站在聖誕樹兩邊，電腦和平板也會蓋滿整個畫面）。進去後選一個基底（松樹、甜筒、可麗露塔、奶油餅乾、可頌塔、布丁、雪人、吐司⋯），掛上星星、糖果、甜點、彩帶和會一閃一閃的燈串，還能自己拍照做成「客製化彩球」，再換上喜歡的背景：星空城市、雪人廣場、狗狗小鎮、貓咪樂園 4 張插畫，月光雪地、雪山小屋 2 個場景，自由選的顏色，或是自己拍的照片。

「完成」頁可以寫名字和一句話，也可以關掉上方的 Merry Christmas，或下方的「ＸＸＸ的聖誕樹」。按「完成」時會先問要不要把樹存成 1080 × 1920 的直式圖片。送出後，會有一隻小動物來送禮物：作者畫的牛奶（比熊）、蜜蜜（紅貴賓）、次郎（柴犬）、小熊、小貓、小兔子、企鵝隨機出現（背景選狗狗小鎮時是牛奶、蜜蜜或次郎其中一隻，選貓咪樂園時是小貓，其他背景七隻隨機），禮物會在樹下跳，點開後會收到一個信件包裹，點包裹才會打開裡面寫著鼓勵或聖誕祝福的信（深紅色郵票樣式的信紙，左上角有聖誕樹剪影）。看完信按「收下了」，牛牛會抱著「神秘禮物」出現，點一下打開是一張照片。

- 純前端：沒有後端、沒有資料庫，不用 Google 試算表，也不用 Apps Script
- 做到一半的樹存在瀏覽器裡（localStorage），下次打開可以繼續做
- 照片只在使用者的手機裡處理，不會上傳到任何地方

## 檔案

| 檔案 | 用途 |
| --- | --- |
| index.html | 網頁本體（畫面、按鈕、樣式），最上面有「網站設定」 |
| cover.jpg、cover-parts.png | 首頁主視覺：紅底和聖誕樹，和拆出來的標題字、星星（同一張透明圖） |
| ui-icons.png | 按鈕和底部分頁的手繪圖示（一張圖裡 12 個） |
| animal-dog.png、animal-poodle.png、animal-shiba.png、animal-bear.png、animal-cat.png、animal-bunny.png、animal-penguin.png | 來送禮物的 7 隻小動物（作者原創插畫）；牛奶（比熊）和蜜蜜（紅貴賓）也是首頁那兩隻 |
| art.js | 所有圖案的畫法：基底、貼紙、彩帶燈串、禮物，和小動物的圖要怎麼放 |
| scenes.js | 背景場景（4 張插畫＋2 個畫出來的場景） |
| bg-taipei.jpg、bg-snowtown.jpg、bg-dogtown-grass.jpg、bg-cats.jpg | 4 張插畫背景（星空城市、雪人廣場、狗狗小鎮、貓咪樂園） |
| app.js | 首頁封面、做樹、拖曳、選色、照片、客製化彩球、送禮動畫、信件包裹、神秘禮物、下載 |
| niuniu-gift.png | 「還有...牛牛的神秘禮物！」：抱著禮物的牛牛（透明背景） |
| gift.jpg | 「還有...牛牛的神秘禮物！」打開後的照片 |
| letter-paper.jpg | 小動物的信用的深紅色紙紋（可以無縫重複鋪） |
| og.jpg | 貼到 LINE、FB、Threads 時的預覽圖（換圖後把 index.html 裡 `og.jpg?v=` 的數字加 1，平台才會抓新圖） |
| favicon.png | 瀏覽器分頁的小圖示（狗狗） |
| apple-touch-icon.png | 加到手機主畫面時的圖示（狗狗） |

## 放上 GitHub Pages

網站放在 GitHub 的 `dotnew2001/xmas-tree`（公開），網址是 https://dotnew2001.github.io/xmas-tree/ 。

之後要改任何檔案：到這個 repo 按「Add file」→「Upload files」，把新的檔案拖進去蓋掉舊的，按「Commit changes」，等 1～2 分鐘網站就會更新。

第一次設定時做過的步驟（換一個帳號或 repo 名稱時再做一次）：

1. 右上角「+」→「New repository」，名稱填 `xmas-tree`，選「Public」，按「Create repository」。
2. 點「uploading an existing file」，把上面 24 個檔案拖進去，按「Commit changes」。
3. 到「Settings」→ 左邊「Pages」→ Source 選「Deploy from a branch」，Branch 選「main」和「/ (root)」，按「Save」。
4. 帳號或 repo 名稱不一樣的話，把 index.html 最上面 `og:url`、`og:image` 裡的網址也換掉，分享到 LINE、FB 時才會出現預覽圖。

## 想自己調整

- 小紙條上的 30 句話：app.js 最上面的 `NOTES`；每封信最後都會再加一句「上帝祝福你，聖誕快樂！」，在 `NOTE_END`
- 第一次打開時的樹：app.js 的 `DEFAULT_TREE`
- 首頁封面：標題字和星星的位置在 app.js 的 `COVER`；星星閃的快慢、標題跳出來的動畫在 index.html 的 `twinkle`、`wordIn`；說明文字大小在 index.html 的 `.wel-text`
- 按「開始」後的下雪開場：app.js 的 `SnowIntro`（`COVER` 是積雪蓋滿畫面的秒數，`END` 是整段結束的秒數）
- 客製化彩球最多幾顆：app.js 的 `BALL_MAX`
- 介面配色、按鈕圓角：index.html 最上面 `:root` 裡的顏色和 `--r-main`、`--r-btn`、`--r-cat`
- 信的打字速度：app.js 的 `typeLetter`（一般字 85 毫秒，逗號、句號會停久一點）
- 背景場景：scenes.js（每個場景有名字、地面種類、字的顏色和畫法）；插畫背景是最上面的 `imageScene(...)` 那幾行，換圖片就改檔名
- 背景調暗多少：art.js 的 `BACK_DIM`（`a` 是深淺，0 就是不調暗）；純色背景不會調暗，選背景的小圖也保持原本的亮度
- 基底、貼紙、小動物：art.js 的 `BASES`、`STICKERS`、`ANIMALS`
- 下面的分頁：基底、裝飾、背景、完成。「裝飾」裡分成吊飾、樹頂、燈串、彩帶、表情（一打開是吊飾）；吊飾的排列順序在 app.js 的 `ORNAMENT_ORDER`
- 「完成」勾勾的顏色：index.html 的 `.tabbar .ico-check`（用 brightness 調亮）
- 彩帶和燈串掛在哪裡：art.js 每個基底裡的 `garland`、`lights`（兩個數字是左右兩端的高度）
- 彩帶粗細：art.js 的 `RIBBON`
- 誰會來送禮：art.js 的 `pickAnimals`：背景選狗狗小鎮一定是牛奶、蜜蜜或次郎（`DOG_TOWN`），選貓咪樂園是小貓，其他背景七隻隨機（比重在 `ANIMAL_WEIGHTS`，上一次來過的那隻比較不會連續出現）。抽到的剛好跟樹的樣子有關時，有機會說特別的故事（`specialStories`：雪人基底的企鵝、鈴鐺的小兔子、巧克力金幣或小熊軟糖的小熊、什麼都沒放的牛奶，機率在 `SPECIAL_CHANCE`）
- 小動物的圖：animal-*.png；名字、畫出來多高（`h`）在 art.js 的 `ANIMAL_ART`，站的位置在 `ANIMAL_SPOTS`；首頁兩隻狗狗的位置在 app.js 的 `COVER.dogs`
- 信的樣式：index.html 的 `.letter`、`.paper`（紙紋是 letter-paper.jpg，齒孔邊是 `--stamp9`，左上角的樹是 `.paper-tree`）
- 神秘禮物：抱著禮物的牛牛是 niuniu-gift.png，打開後的照片是 gift.jpg（換圖就用同樣的檔名蓋掉）；標題和按鈕的字在 index.html 的 `mysteryModal`

## 造訪人數

用 GoatCounter 計算（不用 cookie、不記個人資料），後台在 https://dotnew.goatcounter.com 。只有正式網站會計算，預覽和本機測試不算。

除了造訪人數，後台的頁面列表裡還會看到這幾件事各發生幾次：

- `start-tree`：按了「開始做我的聖誕樹」
- `send-tree`：做完按送出
- `save-image`、`share-image`：儲存或分享了圖片

不想把自己的手機或電腦算進去：用那台裝置打開 https://dotnew2001.github.io/xmas-tree/#toggle-goatcounter 一次（再開一次就恢復計算）。

## 版權

© 2026 @dot_new. All rights reserved.

這個網站的程式碼、插圖（封面、背景、狗狗和其他圖片）與文字都是作者的原創作品，沒有開放授權。歡迎來玩、分享網址；未經同意，請不要複製、轉載、修改，或用在其他網站和作品裡。

（Gaegu 和粉圓 Huninn 兩套字型是 Google Fonts 的開源字型，依它們自己的授權使用。）

## 小提醒

- 在 LINE、IG、FB 裡面打開時，下載圖片常常沒反應：可以長按預覽圖儲存，或改用 Safari、Chrome 打開。iPhone 可以按「分享圖片」再選「儲存影像」，直接存進照片。
- 拍照和選照片用的是手機瀏覽器內建的功能。客製化彩球的圓形取景框要在 https 網址（GitHub Pages 就是）才打得開相機；少數 App 裡的瀏覽器不能開相機，會自動改成「拍一張照片／從相簿選」，再用圓框調整。
- 客製化彩球的照片也只存在那支手機裡（最多 8 顆）。
- 做好的樹和照片只存在那支手機的瀏覽器裡；清除瀏覽器資料、或換一支手機，就看不到之前的樹了。
- 網頁和圖片用的字型是 Google Fonts 的 Gaegu 和粉圓（Huninn），都是開源字型（SIL Open Font License）。
