export const timeFix = () => {
  const time = new Date();
  const hour = time.getHours();
  // eslint-disable-next-line no-nested-ternary
  return hour < 8 ? '早上好' : hour <= 11 ? '上午好' : hour <= 13 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
};
export const welcome = () => {
  const arr = [
    '昨夜雨疏风骤，浓睡不消残酒。',
    '纵使黑云蔽日，我也要燃烧天空，带你找到回家的路。',
    '生为人杰，死亦鬼雄，我辈修士，何惜一战！',
    '迎着风，拥抱彩虹！',
    '千里之行，始于足下。',
    '纵然身朽去，心美亦永恒。',
    '停留是刹那，转身即天涯。',
    '本来阴郁的一天，似乎看到一缕阳光破云而出。',
    '仰天大笑出门去，我辈岂是蓬蒿人。',
    '君埋泉下泥销骨，我寄人间雪满头。',
    '旅程总有一天会迎来终点，不必匆忙。',
    '上善若水，水善利万物而不争。',
    '道生一，一生二，二生三，三生万物。',
    '致虚极，守静笃，万物并作，吾以观复。',
    '天地与我并生，而万物与我为一。',
    '知足不辱，知止不殆，可以长久。',
    '合抱之木，生于毫末；九层之台，起于累土。',
    '大方无隅，大器晚成，大音希声，大象无形。',
    '山高自有客行路，水深自有渡船人。',
    '落霞与孤鹜齐飞，秋水共长天一色。',
    '行到水穷处，坐看云起时。',
    '心外无物，心外无理，心即理也。',
    '知行合一，事上磨练，方得真知。',
    '三人行，必有我师焉；择其善者而从之，其不善者而改之。',
    '学而不思则罔，思而不学则殆。',
    '己所不欲，勿施于人。',
    '穷则独善其身，达则兼善天下。',
    '富贵不能淫，贫贱不能移，威武不能屈，此之谓大丈夫。',
    '非淡泊无以明志，非宁静无以致远。',
    '鞠躬尽瘁，死而后已。',
    '先天下之忧而忧，后天下之乐而乐。',
    '不以物喜，不以己悲。',
    '山重水复疑无路，柳暗花明又一村。',
    '纸上得来终觉浅，绝知此事要躬行。',
    '人生自古谁无死，留取丹心照汗青。',
    '海纳百川，有容乃大；壁立千仞，无欲则刚。',
    '天下兴亡，匹夫有责。',
  ];
  const index = Math.floor(Math.random() * arr.length);
  return arr[index];
};
export const desensitizationMobile = (mobile: string) => {
  if (mobile === undefined || mobile === '') {
    return '';
  }
  // 定义手机号正则表达式
  const reg = /^(1[3-9][0-9])\d{4}(\d{4}$)/;
  // 将手机号中间4位用*号进行显示
  return mobile.replace(reg, '$1****$2');
};

export const desensitizationEmail = (email: string) => {
  const array = email.split('@');
  let email1 = array[0];
  const avg = email1.length / 2;
  email1 = email1.substring(0, email1.length - avg);
  const email2 = array[1];
  return `${email1}***@${email2}`;
};

export default {
  timeFix,
  welcome,
};
