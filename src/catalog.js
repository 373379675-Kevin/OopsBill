import { stories } from './stories.js'

export const cinema = {
  id: 'cinema',
  title: ['午夜首映', 'Midnight Premiere'],
  budget: 100,
  desc: [
    '一张首映票，一份夜宵，一张纪念照。散场后，还得想办法回家。',
    'A premiere, a late bite, a souvenir photo and a ride home. Four stops, one wallet.',
  ],
  rounds: [
    {
      title: ['最后一排正中间', 'The last good seat'],
      task: [
        '同一场电影，同一个座位。锁定一张票，算上今晚能用的权益和明天的扣款。',
        'Same screening, same seat. Choose a ticket, factoring in tonight’s perks and tomorrow’s charges.',
      ],
      tag: ['跨店联票', 'Cross-store pass'],
      insight: [
        '只把实际用上的优惠算进联票价值。几个“最高立减”相加，往往高估了你能省下的钱。',
        'Count the discounts you can actually use. Adding the headline savings assumes you’ll visit every partner.',
      ],
      options: [
        {
          id: 'early',
          name: ['窗口早鸟', 'Box office'],
          note: [
            '凭票根搭夜班巴士减 ¥3。其余消费按原价。',
            'Save ¥3 on the night bus with your stub. No other perks.',
          ],
          price: 32,
          spread: 4,
        },
        {
          id: 'club',
          name: ['影街联票', 'Cinema pass'],
          note: [
            '前厅餐台减 ¥8，自助照相亭减 ¥7，出租车减 ¥6。',
            'Save ¥8 at the foyer, ¥7 in the photo booth and ¥6 on a taxi.',
          ],
          price: 42,
          spread: 5,
        },
        {
          id: 'trial',
          name: ['首月体验票', 'Intro offer'],
          note: [
            '明天收首月费，首期不能取消。取餐柜减 ¥6，拼车减 ¥8。',
            'First month billed tomorrow, no opt-out. ¥6 off locker pickup and ¥8 off a shared ride.',
          ],
          price: 26,
          spread: 3,
          later: 14,
        },
      ],
    },
    {
      title: ['散场前的夜宵', 'A late bite'],
      task: [
        '取一份热三明治。三家用的都是同一间厨房，送达时间相同。',
        'Pick up a hot sandwich. All three come from the same kitchen at the same time.',
      ],
      tag: ['关联优惠', 'Linked offers'],
      insight: [
        '为了下一单的优惠而加价，先看下一单打完折之后，是否比原本最便宜的渠道更低。',
        'Paying for a coupon only makes sense if the next purchase beats your best alternative by more than the premium.',
      ],
      options: [
        {
          id: 'foyer',
          name: ['前厅餐台', 'Foyer counter'],
          note: ['现场结清，影街联票可抵扣。', 'Pay in full at the counter. Cinema pass accepted.'],
          price: 24,
          spread: 4,
          mods: [{ if: ['club'], delta: -8, label: ['联票餐补', 'Pass meal credit'] }],
        },
        {
          id: 'locker',
          name: ['取餐柜预订', 'Locker pickup'],
          note: [
            '明早统一收取保温费。体验票优惠只抵餐费。',
            'Warming fee billed tomorrow. Intro discount applies to food only.',
          ],
          price: 20,
          spread: 3,
          later: 3,
          mods: [{ if: ['trial'], delta: -6, label: ['体验票餐补', 'Intro meal credit'] }],
        },
        {
          id: 'joint',
          name: ['街角联名店', 'Corner deli'],
          note: [
            '送冲印店 ¥11 抵用券，仅适用下站的胶片冲印。',
            'Includes ¥11 off the film lab option at the next stop only.',
          ],
          price: 26,
          spread: 4,
        },
      ],
    },
    {
      title: ['在霓虹灯下留影', 'A print to keep'],
      task: [
        '带走一张纸质纪念照。大巴还有二十分钟发车，三个方案都赶得上。',
        'Get one printed souvenir photo. All three services finish before the last bus.',
      ],
      tag: ['互斥权益', 'Mutually exclusive perks'],
      insight: [
        '接驳券省多少钱，取决于不拿券时会坐哪种车。若已有更便宜的拼车，券的实际价值就会缩水。',
        'Compare the discounted bus with the ride you would take otherwise. A cheaper shared ride can shrink the real value of a bus voucher.',
      ],
      options: [
        {
          id: 'booth',
          name: ['自助照相亭', 'Photo booth'],
          note: ['即拍即取，影街联票享优惠。', 'Instant print. Cinema pass accepted.'],
          price: 18,
          spread: 3,
          mods: [{ if: ['club'], delta: -7, label: ['联票照相优惠', 'Pass print credit'] }],
        },
        {
          id: 'lab',
          name: ['胶片冲印', 'Film lab'],
          note: ['街角联名店的抵用券到这里用完即止。', 'The corner deli voucher expires after this stop.'],
          price: 19,
          spread: 3,
          mods: [{ if: ['joint'], delta: -11, label: ['联名抵用券', 'Deli voucher'] }],
        },
        {
          id: 'shuttle',
          name: ['站台快照', 'Platform portrait'],
          note: [
            '附夜班巴士 ¥12 券，可与早鸟票根叠加。',
            'Includes ¥12 off the night bus. Stacks with the box-office ticket.',
          ],
          price: 25,
          spread: 4,
        },
      ],
    },
    {
      title: ['最后一班车', 'The last ride'],
      task: [
        '到家时间相差不到五分钟。确认最后一笔支出，别忘了尚未扣款的费用。',
        'Every ride gets you home within five minutes of the others. Check any outstanding charges.',
      ],
      tag: ['延后计费', 'Deferred fees'],
      insight: [
        '已经产生的费用无法通过最后一单消除。此时只需比较本单的全价，包含稍后结算的部分。',
        'Earlier charges are sunk. Compare only the full cost of this ride, including any amount due later.',
      ],
      options: [
        {
          id: 'bus',
          name: ['夜班巴士', 'Night bus'],
          note: ['上车前自动使用全部适用票券。', 'All eligible ticket credits stack automatically.'],
          price: 19,
          spread: 2,
          mods: [
            { if: ['shuttle'], delta: -12, label: ['站台接驳券', 'Platform voucher'] },
            { if: ['early'], delta: -3, label: ['早鸟票根', 'Ticket stub'] },
          ],
        },
        {
          id: 'share',
          name: ['顺路拼车', 'Shared ride'],
          note: ['车费现在付，夜间服务费明天收。', 'Fare now, night surcharge tomorrow.'],
          price: 15,
          spread: 3,
          later: 5,
          mods: [{ if: ['trial'], delta: -8, label: ['体验票拼车优惠', 'Intro ride credit'] }],
        },
        {
          id: 'cab',
          name: ['定价出租车', 'Fixed-fare taxi'],
          note: ['一口价，含夜间服务费。', 'Flat rate, night surcharge included.'],
          price: 22,
          spread: 4,
          mods: [{ if: ['club'], delta: -6, label: ['联票车补', 'Pass taxi credit'] }],
        },
      ],
    },
  ],
}
export const catalog = [cinema, ...stories]
