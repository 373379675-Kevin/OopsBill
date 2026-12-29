export const stories = [
  {
    id: 'transit',
    title: ['两岸转机', 'A river between flights'],
    desc: [
      '两趟航班隔了十二小时。拖着大箱子进城，过江吃完喜酒，再去另一座机场。',
      'Twelve hours between flights, a huge suitcase and a wedding across the river. You fly out of a different airport.',
    ],
    budget: 100,
    rounds: [
      {
        title: ['北机场进城', 'Into town'],
        task: [
          '先到江边的换乘中心。晚宴在对岸，散席后你要回到这里，换车去南机场。',
          'Get from North Airport to the riverside hub. You’ll cross the river for dinner and return here for your ride to South Airport.',
        ],
        tag: ['多次抵扣', 'Multi-ride discounts'],
        insight: [
          '两张优惠券可能要换两种车才用得上。把你打算坐的车列出来，再算能兑现几张。',
          'One ticket can promise two discounts on two different services. Match each one to a ride you actually plan to take.',
        ],
        options: [
          {
            id: 'paper',
            name: ['纸质联票', 'Rail ticket with stubs'],
            note: [
              '机场线的票根可以撕成两张券，分别使用。',
              'The ticket comes with two tear-off coupons. Use either or both.',
            ],
            price: 26,
            spread: 5,
            perk: ['渡轮往返减8元，南机场快线减6元', '¥8 off the ferry return and ¥6 off South Express'],
          },
          {
            id: 'cityPass',
            name: ['交通日卡', 'City day pass'],
            note: [
              '含北机场进城单程。南机场在日卡范围外。',
              'Includes the inbound airport ride. The South Airport line is outside the pass zone.',
            ],
            price: 36,
            spread: 5,
            perk: ['站内柜减10元，地铁往返减11元', '¥10 off a station locker and ¥11 off the metro return'],
          },
          {
            id: 'rideClub',
            name: ['叫车体验价', 'Cab club trial'],
            note: [
              '首单送你到换乘中心。领券即开通一期付费会员，离城后扣款。',
              'Your first ride ends at the hub. Claiming the coupons commits you to one paid period, billed after departure.',
            ],
            price: 15,
            spread: 4,
            later: 18,
            perk: ['往返拼车减10元，机场专车减14元', '¥10 off shared rides and ¥14 off an airport cab'],
          },
        ],
      },
      {
        title: ['安顿大箱子', 'Stash the suitcase'],
        task: [
          '宴会厅不收大件。先把箱子交出去，散席回来是晚上九点半。',
          'The venue won’t take luggage. Leave your case somewhere before dinner. You’ll be back at 9:30 pm.',
        ],
        tag: ['附加费', 'Surcharges'],
        insight: [
          '寄存和转运省下的是不同的钱。前者要算晚取费，后者要看下一程是否按件收费。',
          'Storage can run into late collection fees. Forwarding saves a baggage charge only on services that bill by the piece.',
        ],
        options: [
          {
            id: 'relay',
            name: ['直送航站楼', 'Forward to terminal'],
            note: [
              '专人送到南机场，到出发厅凭码领箱。',
              'A courier takes the case to South Airport. Collect it in departures with a code.',
            ],
            price: 35,
            spread: 4,
            perk: ['免去机场巴士17元大件费', 'Avoid the ¥17 airport bus luggage fee'],
          },
          {
            id: 'leftDesk',
            name: ['人工寄存处', 'Luggage counter'],
            note: [
              '柜台开到十点。晚八点后取件，另扣一档夜间费。',
              'Open until 10 pm. Collection after 8 pm triggers a separate evening charge.',
            ],
            price: 14,
            spread: 3,
            later: 9,
            perk: ['带箱乘机场巴士加17元', 'Taking the case on the airport bus costs ¥17 extra'],
          },
          {
            id: 'locker',
            name: ['站内大柜', 'Station locker'],
            note: [
              '按天计费，扫码取件时会印一张快线优惠券。',
              'One flat day rate. The locker prints an express coupon when you collect the case.',
            ],
            price: 26,
            spread: 3,
            mods: [{ if: ['cityPass'], delta: -10, label: ['日卡寄存折扣', 'Day pass locker rate'] }],
            perk: [
              '南机场快线减8元，带箱乘巴士加17元',
              '¥8 off South Express. The bus charges ¥17 for the case',
            ],
          },
        ],
      },
      {
        title: ['过江吃喜酒', 'Across for the wedding'],
        task: [
          '订好换乘中心和宴会厅之间的往返票。三条线都赶得上敬酒和末班接驳。',
          'Book both legs between the hub and the reception. All three routes make the toast and the last airport connection.',
        ],
        tag: ['联程票', 'Connecting fares'],
        insight: [
          '接驳券有时比两张往返票的差价还大。把返程票和机场票放在一起比。',
          'A transfer discount can exceed the gap between two return fares. Price the return and the airport leg together.',
        ],
        options: [
          {
            id: 'metro',
            name: ['地铁往返', 'Metro return'],
            note: [
              '回程出闸时，交通卡自动记一次轨道换乘。',
              'Your return tap records a rail transfer on your card.',
            ],
            price: 19,
            spread: 3,
            mods: [{ if: ['cityPass'], delta: -11, label: ['日卡过江价', 'Pass river fare'] }],
            perk: ['南机场快线再减6元，可叠加', 'Another ¥6 off South Express, stackable'],
          },
          {
            id: 'ferry',
            name: ['渡轮往返', 'Ferry return'],
            note: [
              '回程在码头换乘，船票背面印着巴士券。',
              'The return boat docks by the bus stop. There’s a bus coupon on the back of the ticket.',
            ],
            price: 22,
            spread: 3,
            mods: [{ if: ['paper'], delta: -8, label: ['联票渡轮券', 'Ferry stub'] }],
            perk: ['机场巴士减8元', '¥8 off the airport bus'],
          },
          {
            id: 'pool',
            name: ['往返拼车', 'Shared rides both ways'],
            note: [
              '往返各拼一程，完成两单可领当晚送机券。',
              'Share a car in each direction. Two completed trips earn an airport coupon for tonight.',
            ],
            price: 24,
            spread: 3,
            mods: [{ if: ['rideClub'], delta: -10, label: ['会员拼车券', 'Club ride coupon'] }],
            perk: ['机场专车再减8元，可叠加', 'Another ¥8 off an airport cab, stackable'],
          },
        ],
      },
      {
        title: ['奔赴南机场', 'Last ride south'],
        task: [
          '九点半回到换乘中心。各家已把能用的券都算进去了，选一程到南机场出发厅。',
          'It’s 9:30 pm at the hub. All eligible discounts are applied. Pick your last ride to departures at South Airport.',
        ],
        tag: ['沉没成本', 'Sunk costs'],
        insight: [
          '已经付过的卡费不会因为多刷一次就退回来。最后一程只需比较含行李费的实付价。',
          'Using a membership again won’t refund its fee. On the last leg, compare what’s left to pay, including luggage.',
        ],
        options: [
          {
            id: 'bus',
            name: ['机场巴士', 'Airport bus'],
            note: [
              '大件按件收费，已直送的行李不用上车。',
              'Oversized cases cost extra. Forwarded luggage stays at the airport.',
            ],
            price: 17,
            spread: 4,
            mods: [
              { if: ['!relay'], delta: 17, label: ['大件行李费', 'Oversized case'] },
              { if: ['ferry'], delta: -8, label: ['码头换乘券', 'Pier transfer'] },
            ],
          },
          {
            id: 'express',
            name: ['南机场快线', 'South Express'],
            note: [
              '直达南机场站，车厢有大件架。票根、取件券和换乘优惠可叠加。',
              'Direct to South Airport station, with luggage racks. Ticket stubs, locker vouchers and rail discounts stack.',
            ],
            price: 34,
            spread: 4,
            mods: [
              { if: ['paper'], delta: -6, label: ['联票快线券', 'Express stub'] },
              { if: ['locker'], delta: -8, label: ['大柜取件券', 'Locker voucher'] },
              { if: ['metro'], delta: -6, label: ['轨道换乘', 'Rail transfer'] },
            ],
          },
          {
            id: 'cab',
            name: ['机场专车', 'Airport cab'],
            note: [
              '一口价含大件和过路费，停在出发厅门口。',
              'A fixed fare including the case and tolls, right to the departures curb.',
            ],
            price: 39,
            spread: 4,
            mods: [
              { if: ['rideClub'], delta: -14, label: ['会员送机券', 'Club airport coupon'] },
              { if: ['pool'], delta: -8, label: ['拼车满两单', 'Two shared rides'] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'studio',
    title: ['陶杯短片', 'The ceramic cup brief'],
    desc: [
      '给陶艺工作室拍一条十五秒广告。客户要看釉色，也要拿到每一个原始镜头。',
      'Shoot a 15-second ad for a pottery studio. They want the glaze to shine and every single source file handed over.',
    ],
    budget: 100,
    rounds: [
      {
        title: ['开机拍主镜头', 'Shoot the hero shot'],
        task: [
          '拍一圈陶杯旋转的画面。三台设备的画质都过审，后面还要补拍一组细节。',
          'Film the cup turning on a plinth. The client approved all three cameras. A second shoot for detail shots comes next.',
        ],
        tag: ['容量计费', 'Storage tiers'],
        insight: [
          '拍摄费只收一次，素材却要经过剪辑和交付两道关。记下两批素材的总体积，看看会跨过几道收费门槛。',
          'You pay for the shoot once, but the files pass through editing and delivery. Add up both batches and check each service’s size limits.',
        ],
        options: [
          {
            id: 'houseCam',
            name: ['棚内固定机', 'Studio camera'],
            note: [
              '租棚里现成的机位。原片合计超40GB云服务加价，超60GB寄盘加价。',
              'Use the studio rig for 36 GB of footage. Over 40 GB combined affects cloud rates. Over 60 GB affects drive delivery.',
            ],
            price: 21,
            spread: 4,
            perk: ['36GB素材，棚内代剪减4元', '36 GB of footage and ¥4 off studio editing'],
          },
          {
            id: 'macroKit',
            name: ['微单套机', 'Mirrorless kit'],
            note: [
              '机身带一支微距镜头。原片合计超40GB云服务加价，超60GB寄盘加价。',
              'Shoot 28 GB on a rental camera. Over 40 GB combined affects cloud rates. Over 60 GB affects drive delivery.',
            ],
            price: 26,
            spread: 4,
            perk: ['28GB素材，微距补拍减10元', '28 GB of footage. Included lens saves ¥10 on the macro shot'],
          },
          {
            id: 'phoneRig',
            name: ['手机拍摄架', 'Phone rig'],
            note: [
              '租架子和灯，用自己的手机拍。原片合计超40GB云服务加价。',
              'Rent lights and a mount. Your phone records 12 GB. Cloud rates rise above 40 GB combined.',
            ],
            price: 31,
            spread: 4,
            perk: ['12GB素材，计入剪辑和交付容量', '12 GB of footage to edit and hand over'],
          },
        ],
      },
      {
        title: ['拍出釉色', 'Catch the glaze'],
        task: [
          '补拍釉面特写。两批合计超40GB，云剪加16元，云交付加15元。超60GB寄盘加10元。',
          'Shoot light moving across the glaze. Above 40 GB combined, cloud editing adds ¥16 and link delivery adds ¥15. Above 60 GB, drive delivery adds ¥10.',
        ],
        tag: ['阶梯定价', 'Threshold pricing'],
        insight: [
          '差一档就要扩容时，多花几元拍一组体积更小的镜头，可能同时省下两笔扩容费。恰好卡在上限也算档内。',
          'Near a storage limit, paying more for a smaller second batch can save two overage fees. A total exactly at the limit still fits.',
        ],
        options: [
          {
            id: 'slow',
            name: ['高速慢放', 'Slow motion'],
            note: [
              '用棚里的高速机拍水珠滑过釉面的瞬间。',
              'Use the studio’s high-speed camera to follow a droplet sliding over the glaze.',
            ],
            price: 16,
            spread: 3,
            perk: ['增加28GB，计入剪辑和交付容量', 'Add 28 GB to editing and delivery volume'],
          },
          {
            id: 'macro',
            name: ['微距推镜', 'Macro push-in'],
            note: [
              '沿小滑轨推进到釉面纹路。自带套机镜头可免一笔租金。',
              'Move in on the crackle of the glaze with a slider. The kit lens saves a rental fee.',
            ],
            price: 29,
            spread: 4,
            mods: [{ if: ['macroKit'], delta: -10, label: ['已带微距镜头', 'Lens supplied'] }],
            perk: ['增加12GB，计入剪辑和交付容量', 'Add 12 GB to editing and delivery volume'],
          },
          {
            id: 'stop',
            name: ['逐帧移光', 'Frame-by-frame lighting'],
            note: [
              '逐张移动光源拍照片，连起来就是一道游走的高光。',
              'Move a light between still frames. Played in sequence, the reflection travels around the cup.',
            ],
            price: 27,
            spread: 3,
            perk: ['增加4GB，计入剪辑和交付容量', 'Add 4 GB to editing and delivery volume'],
          },
        ],
      },
      {
        title: ['剪出十五秒', 'Cut to fifteen seconds'],
        task: [
          '把两批原片一起导入，剪成可商用的成片。三种方案都含调色和一次修改。',
          'Bring both batches into one edit and finish a commercial cut. Each option includes color grading and one revision.',
        ],
        tag: ['后续扣款', 'Deferred charges'],
        insight: [
          '预付款、尾款和交付折扣分开显示，容易只记住其中最小的数。把它们合成一笔完整报价再比较。',
          'A deposit, a balance and a delivery credit are easy to misread as separate offers. Put them on the same quote before comparing.',
        ],
        options: [
          {
            id: 'cloudCut',
            name: ['云剪工作区', 'Cloud editing suite'],
            note: [
              '两批原片合计超过40GB需扩容，费用已计入报价。',
              'The quote includes extra editing storage if the two batches exceed 40 GB.',
            ],
            price: 18,
            spread: 3,
            mods: [
              { if: ['houseCam', '!stop'], delta: 16, label: ['云剪超过40GB', 'Editing over 40 GB'] },
              { if: ['macroKit', 'slow'], delta: 16, label: ['云剪超过40GB', 'Editing over 40 GB'] },
            ],
            perk: ['云交付减10元，超量费另算', '¥10 off link delivery. Overage fees still apply'],
          },
          {
            id: 'editBay',
            name: ['按小时租机房', 'Edit bay rental'],
            note: [
              '本地硬盘不限量。这间机房和寄盘柜台共用一台拷贝机。',
              'Unlimited local storage. The rental includes access to the delivery desk’s drive copier.',
            ],
            price: 24,
            spread: 3,
            perk: ['寄盘减12元，超量费另算', '¥12 off drive delivery. Overage fees still apply'],
          },
          {
            id: 'studioCut',
            name: ['棚内代剪', 'Studio editor'],
            note: [
              '现在交定金，交片后自动收尾款。代剪不限素材量。',
              'Pay a deposit now. The balance is billed automatically on delivery. No footage limit.',
            ],
            price: 13,
            spread: 3,
            later: 21,
            mods: [{ if: ['houseCam'], delta: -4, label: ['棚内机位联订', 'Studio camera booking'] }],
            perk: ['专人上门拷贝减9元', '¥9 off an on-site file transfer'],
          },
        ],
      },
      {
        title: ['交付全部原片', 'Hand over the originals'],
        task: [
          '客户今晚收片。成片免费发送，以下只算两批原片的交付费用，容量差价都已计入。',
          'The client wants everything tonight. The final ad goes free. These quotes cover both batches of originals, with size charges included.',
        ],
        tag: ['重复收费', 'Separate allowances'],
        insight: [
          '同一家平台也可能把剪辑空间和交付流量分开卖。确认加购容量的使用范围，别把同一个额度算两次。',
          'Editing storage and download traffic can be sold separately on the same platform. Check which allowance your upgrade actually covers.',
        ],
        options: [
          {
            id: 'link',
            name: ['云交付链接', 'Download link'],
            note: [
              '客户通过私密链接下载。超40GB的流量费与云剪扩容分开收。',
              'The client gets a private link. Above 40 GB, transfer fees are separate from cloud editing storage.',
            ],
            price: 24,
            spread: 4,
            mods: [
              { if: ['cloudCut'], delta: -10, label: ['云剪同平台', 'Cloud suite credit'] },
              { if: ['houseCam', '!stop'], delta: 15, label: ['传输超过40GB', 'Transfer over 40 GB'] },
              { if: ['macroKit', 'slow'], delta: 15, label: ['传输超过40GB', 'Transfer over 40 GB'] },
            ],
          },
          {
            id: 'drive',
            name: ['同城寄盘', 'Drive by courier'],
            note: [
              '含介质和同城配送。超过60GB要换大容量盘。',
              'Includes the drive and local courier. Above 60 GB, a larger drive is required.',
            ],
            price: 31,
            spread: 4,
            mods: [
              { if: ['editBay'], delta: -12, label: ['机房免拷贝费', 'Copying included'] },
              { if: ['houseCam', 'slow'], delta: 10, label: ['换大容量盘', 'Larger drive'] },
            ],
          },
          {
            id: 'onSite',
            name: ['上门拷贝', 'On-site transfer'],
            note: [
              '专人带盘到店，拷到客户电脑上，按趟收费。',
              'A runner copies everything to the client’s computer. Flat fee per visit.',
            ],
            price: 28,
            spread: 4,
            mods: [{ if: ['studioCut'], delta: -9, label: ['代剪顺路交付', 'Editor’s delivery route'] }],
          },
        ],
      },
    ],
  },
  {
    id: 'market',
    title: ['四人补给单', 'Lunch for four'],
    desc: [
      '搬家第一天，锅碗还在箱子里。给四个帮忙的朋友凑一桌免开火的午饭。',
      'Moving day. The pots are still packed. Put together a no-cook lunch for the four friends carrying boxes upstairs.',
    ],
    budget: 100,
    rounds: [
      {
        title: ['分好四份主食', 'Four portions of carbs'],
        task: [
          '先买四人份主食。主食、蔬菜、蛋白质三样共集满6枚章，平台配送减22元。',
          'Pick a staple for four. Collect 6 stamps across carbs, vegetables and protein to save ¥22 on platform delivery.',
        ],
        tag: ['集章门槛', 'Stamp rewards'],
        insight: [
          '多拿一枚章值多少钱，取决于整单还差几枚。先看看剩余两样能拿几枚，再决定要不要为主食加钱。',
          'The value of one extra stamp depends on the whole basket. Check how many the next two items can earn before upgrading the first.',
        ],
        options: [
          {
            id: 'rolls',
            name: ['全麦餐包', 'Wholemeal rolls'],
            note: ['一袋八个，每人两个。常温配送。', 'Eight rolls, two per person. No refrigeration needed.'],
            price: 21,
            spread: 3,
            perk: ['1枚章，满6枚平台配送减22元', '1 stamp. Reach 6 for ¥22 off platform delivery'],
          },
          {
            id: 'rice',
            name: ['海苔饭团', 'Seaweed rice balls'],
            note: [
              '社区厨房出品，四份冷藏。平台配送有冷藏品整单加8元。',
              'Four chilled portions from the neighborhood kitchen. Platform delivery charges ¥8 per order with chilled items.',
            ],
            price: 24,
            spread: 3,
            perk: ['2枚章，社区拼送减8元', '2 stamps and ¥8 off the neighborhood van'],
          },
          {
            id: 'wraps',
            name: ['杂粮卷饼', 'Multigrain wraps'],
            note: ['八张熟饼，拆袋就能卷菜。常温配送。', 'Eight ready-to-eat wraps. No refrigeration needed.'],
            price: 30,
            spread: 4,
            perk: ['3枚章，满6枚平台配送减22元', '3 stamps. Reach 6 for ¥22 off platform delivery'],
          },
        ],
      },
      {
        title: ['加点新鲜菜', 'Add some crunch'],
        task: [
          '再挑一份四人分享的即食蔬菜。只要有冷藏品，平台整单加8元，集满6枚章也照收。',
          'Add ready-to-eat vegetables for four. The platform charges ¥8 once per chilled order, even with the 6-stamp discount.',
        ],
        tag: ['拆分报价', 'Split pricing'],
        insight: [
          '分装费算在菜价里比较。冷藏费要看购物篮里有没有其他冷藏品，整单只收一次。',
          'Include portioning in the vegetable price. For refrigeration, check the rest of the basket first. One order pays the fee only once.',
        ],
        options: [
          {
            id: 'slaw',
            name: ['鲜拌沙拉', 'Fresh slaw'],
            note: [
              '冷藏沙拉，四人份分装费出餐后另扣。',
              'A chilled salad for four. The portioning fee is charged separately after prep.',
            ],
            price: 14,
            spread: 3,
            later: 11,
            perk: ['1枚章，平台冷藏费整单8元', '1 stamp. Platform refrigeration costs ¥8 per order'],
          },
          {
            id: 'tomatoes',
            name: ['即食小番茄', 'Washed cherry tomatoes'],
            note: [
              '四盒洗净的小番茄，室温配送，打开就能分。',
              'Four boxes of washed tomatoes. Ready to share, with no refrigeration needed.',
            ],
            price: 26,
            spread: 4,
            perk: ['2枚章，满6枚平台配送减22元', '2 stamps. Reach 6 for ¥22 off platform delivery'],
          },
          {
            id: 'cucumbers',
            name: ['迷你黄瓜', 'Mini cucumbers'],
            note: [
              '菜站自营，八根洗净独立装，常温配送。另送菜站取货券。',
              'Eight washed, individually wrapped cucumbers. The produce depot includes a pickup voucher. No refrigeration needed.',
            ],
            price: 29,
            spread: 4,
            perk: ['3枚章，菜站取货减12元', '3 stamps and ¥12 off depot pickup'],
          },
        ],
      },
      {
        title: ['补齐蛋白质', 'Finish with protein'],
        task: [
          '选够四人份。凑满6枚章可抵平台配送22元，多余的章今天用不上，其他送法不认章。',
          'Pick protein for four. Six stamps take ¥22 off platform delivery only. Extra stamps have no value today.',
        ],
        tag: ['凑单差价', 'The cost of topping up'],
        insight: [
          '抵扣额和实际节省可能差很远。算出补齐印章的差价，再把打折后的平台配送和其他取货方式比一次。',
          'Subtract the price of earning the last stamps from the reward. Then compare the discounted platform rate with the other ways to get lunch.',
        ],
        options: [
          {
            id: 'beans',
            name: ['熟鹰嘴豆', 'Cooked chickpeas'],
            note: [
              '四袋即食鹰嘴豆，常温配送。',
              'Four ready-to-eat pouches of chickpeas. No refrigeration needed.',
            ],
            price: 22,
            spread: 3,
            perk: ['1枚章，满6枚平台配送减22元', '1 stamp. Reach 6 for ¥22 off platform delivery'],
          },
          {
            id: 'eggs',
            name: ['冷藏熟蛋', 'Chilled egg packs'],
            note: [
              '四盒剥壳熟蛋，每盒两枚，需冷藏配送。',
              'Four twin packs of peeled, cooked eggs. Keep chilled in transit.',
            ],
            price: 25,
            spread: 4,
            perk: ['2枚章，平台冷藏费整单8元', '2 stamps. Platform refrigeration costs ¥8 per order'],
          },
          {
            id: 'tuna',
            name: ['袋装金枪鱼', 'Tuna pouches'],
            note: [
              '四袋原味金枪鱼，撕开可吃，常温配送。',
              'Four tear-open pouches of plain tuna. No refrigeration needed.',
            ],
            price: 29,
            spread: 4,
            perk: ['3枚章，满6枚平台配送减22元', '3 stamps. Reach 6 for ¥22 off platform delivery'],
          },
        ],
      },
      {
        title: ['送到新家', 'Get lunch home'],
        task: [
          '朋友们十二点歇工。三种方式都能准时拿齐午饭，取货券、印章和冷藏费已计入。',
          'Your friends break at noon. All three options get lunch there on time. Rates include vouchers, stamps and refrigeration.',
        ],
        tag: ['费用范围', 'What a reward covers'],
        insight: [
          '集满印章只是多了一个优惠选项。先把服务费和冷藏费加回去，再看哪种送法总价低。',
          'A full stamp card gives you one more discounted option. Include service fees and refrigeration when comparing it with the others.',
        ],
        options: [
          {
            id: 'platform',
            name: ['平台配送', 'Platform delivery'],
            note: [
              '满6枚章抵22元运费。服务费照收，有冷藏品整单另加8元。',
              'Six stamps cover ¥22 in shipping. Service fees remain, plus ¥8 once for any chilled goods.',
            ],
            price: 27,
            spread: 4,
            mods: [
              { if: ['rolls', 'tomatoes', 'tuna'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['rolls', 'cucumbers', '!beans'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['rice', 'slaw', 'tuna'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['rice', 'tomatoes', '!beans'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['rice', 'cucumbers'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['wraps', 'slaw', '!beans'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['wraps', '!slaw'], delta: -22, label: ['集满6枚章', '6-stamp reward'] },
              { if: ['rice'], delta: 8, label: ['整单冷藏', 'Chilled order'] },
              { if: ['!rice', 'slaw'], delta: 8, label: ['整单冷藏', 'Chilled order'] },
              { if: ['!rice', '!slaw', 'eggs'], delta: 8, label: ['整单冷藏', 'Chilled order'] },
            ],
          },
          {
            id: 'depot',
            name: ['菜站取货', 'Depot pickup'],
            note: [
              '整单合箱到附近菜站，含代收和保冷，走两分钟自取。',
              'Consolidated shipping to a depot two minutes away on foot. Handling and cold storage included.',
            ],
            price: 22,
            spread: 4,
            mods: [{ if: ['cucumbers'], delta: -12, label: ['菜站取货券', 'Depot voucher'] }],
          },
          {
            id: 'van',
            name: ['社区拼送', 'Neighborhood van'],
            note: [
              '搭社区厨房的冷藏车送到楼下，按户收费。',
              'The neighborhood kitchen’s refrigerated van delivers to your building for a flat household rate.',
            ],
            price: 23,
            spread: 4,
            mods: [{ if: ['rice'], delta: -8, label: ['社区厨房同车', 'Kitchen order discount'] }],
          },
        ],
      },
    ],
  },
  {
    id: 'festival',
    title: ['河畔音乐节', 'Riverside festival'],
    desc: [
      '河畔音乐节只办一晚。散场时三个出口分流，想退回押金，得跟对那条队。',
      'The riverside stage is live for one night. At closing time the crowd splits three ways, and so do the return counters.',
    ],
    budget: 100,
    rounds: [
      {
        title: ['领入场腕带', 'Choose a wristband'],
        task: [
          '选一张能看完整场的票。看完压轴演出才能离开，散场只能走一个出口，东、西门各有退还点。',
          'Stay through the headline set. You can use only one exit after the show. East and West each have a returns desk.',
        ],
        tag: ['交叉优惠', 'Cross-promotions'],
        insight: [
          '腕带上的饮水券和车券可能分属两道门。领券时先核对退还点，看看两笔优惠能否和退押金一起兑现。',
          'A wristband’s drink credit and shuttle coupon may point to opposite gates. Check where you can return the cup before valuing both offers.',
        ],
        options: [
          {
            id: 'bank',
            name: ['河岸联票', 'Riverbank ticket'],
            note: [
              '含全场入场和两张合作商户券。买饮品时可用券，散场路线自选。',
              'Full admission with two partner credits. Redeem one at the drink stand and choose your own exit later.',
            ],
            price: 30,
            spread: 4,
            perk: ['西门钢杯减9元，东门接驳减8元', '¥9 off the West steel cup and ¥8 off the East shuttle'],
          },
          {
            id: 'bridge',
            name: ['桥头联票', 'Bridge ticket'],
            note: [
              '含全场入场，桥头摊位送饮水优惠，返程车券限西门。',
              'Full admission, a drink credit from the bridge stall and a ride coupon valid only at West.',
            ],
            price: 29,
            spread: 3,
            perk: ['东门水壶减8元，西门接驳减10元', '¥8 off the East flask and ¥10 off the West shuttle'],
          },
          {
            id: 'grandstand',
            name: ['看台分期票', 'Split-payment ticket'],
            note: [
              '首付款换全场腕带，明天自动扣剩余票款。中门看台另售遮雨座。',
              'Your down payment gets you full admission. The balance is collected tomorrow. Covered seating is sold separately.',
            ],
            price: 18,
            spread: 6,
            later: 24,
            perk: ['廊下座减5元，中门接驳减6元', '¥5 off a covered seat and ¥6 off the Central shuttle'],
          },
        ],
      },
      {
        title: ['备足饮用水', 'Water for the evening'],
        task: [
          '场内买足一升水。标价已含杯壶押金，散场从对应出口归还才退款，走别处就把容器带回家。',
          'Buy a liter of water inside. Reusable containers include a deposit. Return yours at the matching exit for a refund, or take it home.',
        ],
        tag: ['押金去向', 'Refund conditions'],
        insight: [
          '押金能否退回取决于最后一道门。按退还和留下两种情况各算一遍，看看改道的车费会吃掉多少退款。',
          'A deposit depends on the exit you take. Price both keeping and returning the container, including the extra fare to reach the right gate.',
        ],
        options: [
          {
            id: 'flask',
            name: ['东门水壶', 'East flask'],
            note: [
              '一升装满，壶上刻有东门标识。出口还壶时退押金。',
              'A full one-liter flask marked East. Return it at that exit for the deposit.',
            ],
            price: 27,
            spread: 3,
            mods: [{ if: ['bridge'], delta: -8, label: ['桥头饮水券', 'Bridge drink credit'] }],
            perk: ['仅东门退押金13元', '¥13 back at East only'],
          },
          {
            id: 'steel',
            name: ['西门钢杯', 'West steel cup'],
            note: [
              '半升钢杯装满，再免费续一次。西门回收杯子。',
              'A half-liter steel cup with one free refill. Return it at West.',
            ],
            price: 29,
            spread: 3,
            mods: [{ if: ['bank'], delta: -9, label: ['河岸饮水券', 'Riverbank drink credit'] }],
            perk: ['仅西门退押金17元', '¥17 back at West only'],
          },
          {
            id: 'bottles',
            name: ['两瓶水', 'Two bottles'],
            note: [
              '两瓶各半升，空瓶投场内回收箱。没有押金。',
              'Two half-liter bottles. Drop the empties in a recycling bin. No deposit.',
            ],
            price: 20,
            spread: 4,
          },
        ],
      },
      {
        title: ['等压轴演出', 'Stay dry for the finale'],
        task: [
          '雨下起来了。找个能避雨看完演出的办法。同一出口可同时退雨具和杯壶，不能跨门退。',
          'Rain starts before the finale. Stay dry until the last song ends. You can return rain gear and drinkware together at one gate only.',
        ],
        tag: ['合并退款', 'Combining refunds'],
        insight: [
          '两笔押金能在同一道门退，才可以一起从车费里扣。分在两道门时，只能把一边的退款计入预算。',
          'Two deposits can lower one shuttle bill if the return counters coincide. With different gates, count only the refund from the gate you use.',
        ],
        options: [
          {
            id: 'poncho',
            name: ['东门雨披', 'East poncho'],
            note: [
              '披上就能在河岸看演出。标价含押金，走其他门可带走。',
              'Watch from the riverbank in a poncho. The price includes a deposit. Keep it if you leave another way.',
            ],
            price: 26,
            spread: 4,
            perk: [
              '仅东门退押金12元，可与水壶一起退',
              '¥12 back at East only. Return with the flask if you have both',
            ],
          },
          {
            id: 'seat',
            name: ['廊下座', 'Covered seat'],
            note: [
              '坐在有顶长廊看完全场，哪边都能出，无押金。',
              'A seat under the covered arcade through the finale. Any exit, no deposit.',
            ],
            price: 21,
            spread: 4,
            mods: [{ if: ['grandstand'], delta: -5, label: ['看台票折扣', 'Seat discount'] }],
          },
          {
            id: 'umbrella',
            name: ['西门雨伞', 'West umbrella'],
            note: [
              '在后排撑伞区看演出。标价含押金，走其他门可带走。',
              'Watch from the rear umbrella zone. The price includes a deposit. Keep the umbrella if you leave another way.',
            ],
            price: 26,
            spread: 3,
            perk: [
              '仅西门退押金15元，可与钢杯一起退',
              '¥15 back at West only. Return with the steel cup if you have both',
            ],
          },
        ],
      },
      {
        title: ['选一道门散场', 'One way out'],
        task: [
          '三个出口都有车回市区。选定后会在该门归还所有可退物品，车费已扣除车券和退款。',
          'Every shuttle goes downtown. You’ll return all eligible items at the exit you choose. Each fare already reflects coupons and refunds.',
        ],
        tag: ['净支出', 'Net cost'],
        insight: [
          '退得最多的出口，原价也可能最高。把车票减去能拿回的押金，才知道从每道门离场还需花多少。',
          'The biggest refund can come with the highest fare. Subtract the deposits you can recover at each exit to see what that route costs you.',
        ],
        options: [
          {
            id: 'east',
            name: ['东门接驳', 'East shuttle'],
            note: [
              '东门收水壶和雨披，西门的物品随身带走。',
              'Return the flask and poncho here. Keep any items from West.',
            ],
            price: 40,
            spread: 5,
            mods: [
              { if: ['bank'], delta: -8, label: ['河岸车券', 'Riverbank fare credit'] },
              { if: ['flask'], delta: -13, label: ['归还水壶', 'Flask returned'] },
              { if: ['poncho'], delta: -12, label: ['归还雨披', 'Poncho returned'] },
            ],
          },
          {
            id: 'central',
            name: ['中门接驳', 'Central shuttle'],
            note: [
              '中门直接上车，没有退还点，所有物品随身带走。',
              'Board directly at Central. There is no returns desk, so keep all your items.',
            ],
            price: 26,
            spread: 5,
            mods: [{ if: ['grandstand'], delta: -6, label: ['看台车券', 'Covered stand credit'] }],
          },
          {
            id: 'west',
            name: ['西门接驳', 'West shuttle'],
            note: [
              '西门收钢杯和雨伞，东门的物品随身带走。',
              'Return the steel cup and umbrella here. Keep any items from East.',
            ],
            price: 46,
            spread: 3,
            mods: [
              { if: ['bridge'], delta: -10, label: ['桥头车券', 'Bridge fare credit'] },
              { if: ['steel'], delta: -17, label: ['归还钢杯', 'Steel cup returned'] },
              { if: ['umbrella'], delta: -15, label: ['归还雨伞', 'Umbrella returned'] },
            ],
          },
        ],
      },
    ],
  },
]
