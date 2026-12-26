export const hues=['pink','violet','mint','sky','gold','coral','lime','cocoa'];
const hueNames=['분홍','보라','민트','하늘','금빛','산호','연두','코코아'];
export const kits=[
 ['potion','물약','round square flask','둥근 병|각진 병|플라스크','star heart moon leaf ribbon','별|하트|달|잎|리본',1],
 ['herb','약초','fern sprig clover','고사리|잎가지|클로버','bud berries dew bloom cotton','꽃봉오리|열매|이슬|꽃|솜털',2],
 ['gem','광석','crystal cluster geode','결정|군집|정동석','spark moon vine heart veins','광채|달|덩굴|하트|금맥',3],
 ['weapon','무기','sword staff axe','검|지팡이|도끼','ruby wing bow sun thorn','루비|날개|매듭|태양|가시',1],
 ['jewel','장신구','ring pendant tiara','반지|목걸이|왕관','diamond heart star pearl rose','다이아|하트|별|진주|장미',0],
 ['dessert','디저트','cake donut sundae','케이크|도넛|파르페','cherry cream wafer berry mint','체리|크림|웨이퍼|딸기|민트',5],
 ['plush','인형','bunny bear cat','토끼|곰|고양이','bow bloom crown sprout star','리본|꽃|왕관|새싹|별',0],
 ['fish','물고기','koi puffer angel','비단잉어|복어|열대어','stripes dots heart scale sparkle','줄무늬|물방울|하트|비늘|반짝이',3],
 ['book','책','tome diary scroll','마도서|일기장|두루마리','moon star key sprout seal','달|별|열쇠|새싹|봉인',1],
 ['bag','가방','purse pack basket','복주머니|배낭|바구니','bell ribbon blossom star heart','방울|리본|꽃|별|하트',7],
 ['flower','꽃','daisy tulip lily','데이지|튤립|나리','butterfly bee dew star bow','나비|꿀벌|이슬|별|리본',0],
 ['mushroom','버섯','cap tall twin','둥근 갓|고깔|쌍둥이','spots stars moss bloom crystal','점박이|별빛|이끼|꽃|수정',5]
].map(([id,name,b,ko,m,detail,t])=>({id,name,b:b.split(' '),shapes:ko.split('|'),m:m.split(' '),details:detail.split('|'),t}));
