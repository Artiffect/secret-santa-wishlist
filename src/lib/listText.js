import { WISHLIST } from '../data/wishlist.js';

// 「Copy list」로 복사할 텍스트를 지금 고른 언어로 만든다.
export function buildListText(t) {
  const lines = [
    t('copyText.title'),
    `${t('info.budget')}: ${t('info.budgetValue')}`,
    `${t('info.sizes')}: ${t('info.sizesValue')}`,
    '',
    t('copyText.pickOne'),
  ];

  WISHLIST.forEach((item, i) => {
    const base = `items.${item.id}`;
    lines.push('', `${i + 1}. ${t(`${base}.name`)}`);
    for (const fact of t(`${base}.facts`)) {
      lines.push(`   - ${fact.label}: ${fact.value}`);
    }
    for (const photo of item.samples ?? []) {
      if (photo.sale && photo.key) {
        lines.push(
          `   🏷️ ${t(`${base}.links.${photo.key}`)}: ${t('item.sale')} ${photo.sale.price} (${photo.sale.was}) · ${t('item.saleNote')}`,
        );
      }
    }
    for (const link of item.links) {
      lines.push(`   🔗 ${t(`${base}.links.${link.key}`)}: ${link.url}`);
    }
  });

  lines.push('', `💌 ${t('copyText.anything')}`);
  return lines.join('\n');
}
