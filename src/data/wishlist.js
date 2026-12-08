// 위시리스트 아이템. 글자는 i18n/*.json의 items.<id>에 있고, 여기에는 언어와 무관한 값만 둔다.
// box.w / box.h: 선물 상자 크기(px, 화면에 따라 배율 --s로 줄어듦)
// wrap: 포장지 색, ribbon: 리본 색, pattern: 포장지 무늬(plaid 체크 | snowflake 눈꽃 | foil 엠보싱 금박)
// accent: 아이템 카드의 일러스트 색
// samples: 예시 사진 목록 (있으면 카드 위쪽 일러스트 자리에 뜨고, 여러 장이면 버튼으로 넘긴다)
//   key: 사진 이름으로 쓸 links 글자 키, sale: { price, was } 세일가와 원래 가격
// links[].store: 버튼 오른쪽에 보일 매장 이름 (없으면 Amazon.ca)
import pajamasSample from '../assets/sample-pajamas.jpg';
import hoodieSample from '../assets/sample-roots-hoodie.jpg';
import longsleeveSample from '../assets/sample-roots-longsleeve.jpg';
import nikeCrewSample from '../assets/sample-nike-crew.jpg';
import ankerSample from '../assets/sample-anker-nano.jpg';

export const WISHLIST = [
  {
    id: 'pajamas',
    wrap: '#7e1b28',
    ribbon: '#cfae63',
    pattern: 'plaid',
    accent: '#8e1f2c',
    box: { w: 118, h: 90 },
    samples: [{ src: pajamasSample, w: 476, h: 800 }],
    links: [],
  },
  {
    id: 'comfy',
    wrap: '#ece2cd',
    ribbon: '#234a3a',
    pattern: 'snowflake',
    accent: '#234a3a',
    box: { w: 140, h: 72 },
    samples: [
      // sale: 세일가. 세일이 끝나 가격이 오르면 이 줄을 지운다
      { src: hoodieSample, w: 480, h: 600, key: 'hoodie', sale: { price: 'CA$54.98', was: 'CA$94.00' } },
      { src: nikeCrewSample, w: 480, h: 600, key: 'crewneck' },
      { src: longsleeveSample, w: 480, h: 600, key: 'longsleeve' },
    ],
    links: [
      {
        key: 'hoodie',
        store: 'Roots',
        url: 'https://www.roots.com/ca/en/organic-original-kanga-hoodie-39040927.html?dwvar_39040927_color=GE5',
      },
      {
        key: 'longsleeve',
        store: 'Roots',
        url: 'https://www.roots.com/ca/en/mens-organic-perfect-pepper-long-sleeve-t-shirt-39031442.html?dwvar_39031442_color=003',
      },
    ],
  },
  {
    id: 'powerbank',
    wrap: '#c4a05a',
    ribbon: '#7e1b28',
    pattern: 'foil',
    accent: '#7a5a22',
    box: { w: 98, h: 104 },
    samples: [{ src: ankerSample, w: 600, h: 600 }],
    links: [{ key: 'main', url: 'https://www.amazon.ca/dp/B0F8J4ZTFT' }],
  },
];
