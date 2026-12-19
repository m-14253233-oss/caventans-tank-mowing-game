import type { Audio } from '../engine/audio'
import { defaultCustomization, todayKey, type Customization, type SaveData, type SaveStore } from '../engine/save'
import { carAbility, carById, carStats, CAR_MODEL_STATS, CARS, RARITY_INFO, upgradeCost, upgradesFor, WEAPONS, type CarDef } from '../game/cars'
import { formatCoins, formatTime, isVip, missionClaimed, missionProgress, MISSIONS, MONTHLY, PACKS, type Pack } from '../game/economy'
import { LEVELS, MONSTERS } from '../game/levels'
import { sanitizeName, sanitizeRoom, type Role, type RoomState, SEATS, type Seat } from '../net/protocol'

export type Screen = 'boot' | 'title' | 'garage' | 'levels' | 'missions' | 'shop' | 'online' | 'bestiary' | 'leaderboard' | 'hud' | 'settings'

export type OnlineView = {
  status: 'idle' | 'connecting' | 'lobby' | 'error' | 'unavailable' | 'reconnecting'
  room: string
  role: Role
  state: RoomState | null
  message: string
}

export type HudView = {
  hp: number
  maxHp: number
  shield: boolean
  coins: number
  kills: number
  combo: number
  wave: number
  waveTotal: number
  levelName: string
  online: boolean
  skill: string
  skillCooldown: number
  dashCooldown: number
  boss: { hp: number; maxHp: number } | null
  players: Array<{ seat: string; name: string; hp: number; maxHp: number; kills: number; alive: boolean; connected: boolean; car: string }>
  seat: string
}

export type ResultView = { victory: boolean; kills: number; coins: number; bossKills: number; combo: number; seconds: number; stars: number; levelName: string; online: boolean }

export type UiActions = {
  go(screen: Screen): void
  startLevel(id: string): void
  unlockLevel(id: string): void
  selectCar(id: string): void
  useCar(id: string): void
  unlockCar(id: string): void
  upgradeCar(id: string, stat: 'speed' | 'attack' | 'armor'): void
  customize(id: string, patch: Partial<Customization>): void
  claimMission(id: string): void
  buyPack(pack: Pack): void
  buyMonthly(): void
  claimVipDaily(): void
  watchAd(): void
  createRoom(): void
  joinRoom(code: string): void
  startOnline(): void
  leaveRoom(): void
  copyInvite(): void
  pause(open: boolean): void
  quitBattle(): void
  restartBattle(): void
  settings(patch: Partial<SaveData>): void
  claimAdReward(): void
  setRoomCar(id: string): void
  toggleName(name: string): void
}

const UI_I18N: Record<string, [string, string, string]> = {
  '战车割草大作战':['Tank Mower Mayhem','戦車草刈り大作戦','탱크 잔디깎기 대작전'], '战车割草':['Tank Mower','戦車草刈り','탱크 잔디깎기'], '设置':['Settings','設定','설정'], '返回主页':['Back to Home','ホームに戻る','홈으로'], '开始游戏':['Start Game','ゲーム開始','게임 시작'], '战车选择':['Garage','ガレージ','차고'], '任务与奖励':['Missions & Rewards','ミッションと報酬','임무 및 보상'], '排行榜':['Leaderboard','ランキング','순위표'], '本地排行榜':['Local Leaderboard','ローカルランキング','로컬 순위표'], '本机战绩':['Local Records','ローカル記録','로컬 기록'], '本地战绩 · 击杀榜':['Local records · Kills','ローカル記録・撃破数','로컬 기록 · 처치'], '怪物图鉴':['Monster Index','モンスター図鑑','몬스터 도감'], '认识猎场中的敌人':['Meet the enemies','敵を知ろう','적 알아보기'], '金币商店':['Coin Shop','コインショップ','코인 상점'], '游戏设置':['Game Settings','ゲーム設定','게임 설정'], '累计击杀':['Total Kills','累計撃破数','누적 처치'], '车库收藏':['Garage Collection','ガレージコレクション','차고 컬렉션'], '最高连杀':['Best Combo','最高コンボ','최고 연속 처치'], '未来战车 · 怪潮生存':['Future Tanks · Horde Survival','未来戦車・大群サバイバル','미래 전차 · 무리 생존'], '驾驭你的未来战车，在夕阳下的赛道迎战怪潮。解锁十四款战车、改装专属武器，单人开战或与好友并肩清场。':['Drive your futuristic tank into the sunset and face the monster horde. Unlock 14 vehicles, customize weapons, and fight solo or with friends.','未来の戦車を操り、夕暮れのコースで怪物の大群に挑もう。14台を解放し、武器を改造して、ソロまたは仲間と戦おう。','미래 전차를 몰고 석양의 트랙에서 몬스터 무리에 맞서세요. 14종 전차를 해금하고 무기를 개조해 혼자 또는 친구와 함께 싸우세요.'], '单人闯关 · 割草猎潮':['Solo Campaign · Horde Hunt','ソロ攻略・大群ハント','싱글 캠페인 · 무리 사냥'], '怪物档案':['Monster File','モンスターファイル','몬스터 기록'], '攻击方式':['Attack Pattern','攻撃方法','공격 방식'], '生命':['HP','体力','체력'],  '伤害':['Damage','ダメージ','피해량'], '奖励':['Reward','報酬','보상'], '金币':['Coins','コイン','코인'], '战车车库':['Vehicle Garage','車両ガレージ','전차 차고'], '已拥有':['Owned','所持済み','보유'], '使用中':['In Use','使用中','사용 중'], '当前出战':['Selected','選択中','선택됨'], '选择出战':['Select Vehicle','出撃車両に選択','출전 차량 선택'], '前往关卡':['Go to Levels','ステージへ','스테이지로'], '开通 VIP 解锁':['Unlock with VIP','VIPで解放','VIP로 해금'], '金币不足':['Not Enough Coins','コイン不足','코인 부족'], '攻击力':['Attack','攻撃力','공격력'], '护甲':['Armor','装甲','장갑'], '技能':['Skill','スキル','스킬'], '车漆':['Paint','塗装','도색'], '底盘灯':['Underbody Lights','アンダーライト','하부 조명'], '轮毂':['Rims','ホイール','휠'], '车顶':['Roof','ルーフ','루프'], '尾翼':['Spoiler','スポイラー','스포일러'], '贴花':['Decals','デカール','데칼'], 'VIP 专属整车改装':['VIP Vehicle Customization','VIP専用カスタマイズ','VIP 전용 차량 개조'], '解锁 VIP 专属调校':['Unlock VIP Tuning','VIP専用チューニングを解放','VIP 전용 튜닝 해금'], '一键套用':['Apply Preset','プリセット適用','프리셋 적용'], '闯关模式':['Campaign','キャンペーン','캠페인'], '猎场地图':['Hunt Maps','ハントマップ','사냥터 지도'], '出战：':['Selected: ','出撃：','출전: '], '每关都有递进的怪物波次与 Boss。通关解锁下一张地图，首次通关奖励大量金币。':['Each level has escalating monster waves and a boss. Clear it to unlock the next map and earn a large first-clear coin bonus.','各ステージには段階的な敵の波とボスが登場。クリアすると次のマップが解放され、初回クリアで大量のコインを獲得。','각 스테이지에는 점점 강해지는 몬스터 웨이브와 보스가 등장합니다. 클리어하면 다음 맵이 열리고 첫 클리어 보너스를 받습니다.'], '每日任务':['Daily Missions','デイリーミッション','일일 임무'], '狩猎委托':['Hunt Contracts','ハント依頼','사냥 의뢰'], '今日进度':['Today’s Progress','今日の進捗','오늘 진행'], '已领取':['Claimed','受取済み','수령 완료'], '领取':['Claim','受け取る','받기'], '补给与礼包':['Supplies & Packs','補給とパック','보급 및 패키지'], '余额':['Balance','残高','잔액'], '联机合作':['Co-op Multiplayer','オンライン協力','온라인 협동'], '组队狩猎':['Hunt Together','チームハント','팀 사냥'], '战车状态':['Vehicle Status','車両ステータス','전차 상태'], '护盾':['Shield','シールド','방패'], '击杀':['Kills','撃破','처치'], '队伍生命值':['Team Health','チームHP','팀 체력'], '击杀排行榜':['Kill Leaderboard','撃破ランキング','처치 순위'], 'WASD 驾驶 · 鼠标瞄准 · 左键/空格 开火 · Shift 冲刺 · E 技能':['WASD Drive · Mouse Aim · Click/Space Fire · Shift Dash · E Skill','WASD移動・マウス照準・クリック/Space射撃・Shiftダッシュ・Eスキル','WASD 이동 · 마우스 조준 · 클릭/Space 발사 · Shift 대시 · E 스킬'], '开火':['Fire','射撃','발사'], '持续连射':['Auto Fire','連射','연속 발사'], '冲刺':['Dash','ダッシュ','대시'], '短时加速':['Short Boost','短時間加速','짧은 가속'], '主动技能':['Active Skill','アクティブスキル','액티브 스킬'], '暂停':['Pause','一時停止','일시정지'], '语言':['Language','言語','언어'], '音频':['Audio','オーディオ','오디오'], '音乐音量':['Music Volume','音楽音量','음악 음량'], '音效音量':['SFX Volume','効果音音量','효과음 음량'], '静音':['Mute','ミュート','음소거'], '触控键音效':['Touch SFX','タッチ効果音','터치 효과음'], '触控反馈':['Touch Feedback','タッチ操作','터치 피드백'], '按键震动':['Button Vibration','ボタン振動','버튼 진동'], '震动需设备和浏览器支持；iPad 若不支持会自动静默忽略。':['Vibration requires device/browser support; unsupported iPads will ignore it.','振動には端末とブラウザーの対応が必要です。未対応のiPadでは無効になります。','진동은 기기와 브라우저 지원이 필요합니다. 지원하지 않는 iPad에서는 자동으로 무시됩니다.'], '画面':['Display','画面','화면'], '画质':['Quality','画質','화질'], '低':['Low','低','낮음'], '中':['Medium','中','보통'], '高':['High','高','높음'], '减少镜头抖动':['Reduce Camera Shake','カメラ揺れを軽減','카메라 흔들림 감소'], '存档会自动保存在本机浏览器中，包含金币、战车、升级、改装与会员状态。':['Your save is stored in this browser, including coins, vehicles, upgrades, customizations, and VIP status.','セーブデータはこのブラウザーに保存されます。コイン、車両、強化、改造、VIP状態が含まれます。','저장 데이터는 이 브라우저에 보관되며 코인, 전차, 업그레이드, 개조 및 VIP 상태가 포함됩니다.'], '本地战绩榜':['Local Records','ローカル記録','로컬 기록'], '完成对局后，战绩会保存在本机并显示于此。':['Finish a match to save your local result here.','対戦を終えると、結果がここに保存されます。','경기를 마치면 결과가 여기에 저장됩니다.'], '胜利':['Victory','勝利','승리'], '失败':['Defeat','敗北','패배'], '连杀':['Combo','コンボ','연속 처치'], '已暂停':['Paused','一時停止中','일시정지'], '联机对局仍在服务器上继续。':['The online match continues on the server.','オンライン対戦はサーバー上で続行中です。','온라인 경기는 서버에서 계속 진행됩니다.'], '喘口气，猎场不会跑。':['Take a breather. The hunt can wait.','一息つきましょう。狩り場は逃げません。','잠시 쉬어도 사냥터는 그대로예요.'], '继续战斗':['Resume','戦闘再開','전투 계속'], '重新开始':['Restart','再スタート','다시 시작'], '狩猎完成':['Hunt Complete','ハント完了','사냥 완료'], '战车被击毁':['Vehicle Destroyed','車両撃破','전차 파괴'], '任务完成':['Mission Complete','ミッション達成','임무 완료'], '获得':['Earned','獲得','획득'], '金币不足，先去狩猎或领取任务奖励':['Not enough coins. Hunt or claim mission rewards first.','コイン不足です。狩りをするかミッション報酬を受け取りましょう。','코인이 부족합니다. 사냥하거나 임무 보상을 받으세요.'], '已设为出战战车':['Vehicle selected','出撃車両に設定しました','출전 차량으로 설정됨'], 'VIP 专属改装，请先开通会员':['VIP customization. Subscribe first.','VIP専用改造です。先に会員登録してください。','VIP 전용 개조입니다. 먼저 가입하세요.'], '正在连接联机服务…':['Connecting to multiplayer…','オンラインサービスに接続中…','멀티플레이어 연결 중…'], '正在读取房间配置':['Loading room settings','ルーム設定を読み込み中','방 설정 불러오는 중'], '取消':['Cancel','キャンセル','취소'], '开始狩猎':['Start Hunt','ハント開始','사냥 시작'], '等待房主开始':['Waiting for host','ホストの開始を待っています','호스트 대기 중'], '房间号码':['Room Code','ルームコード','방 코드'], '加入房间':['Join Room','ルームに参加','방 참가'], '创建房间':['Create Room','ルーム作成','방 만들기'], '创建':['Create','作成','생성'], '加入':['Join','参加','참가'], '每局都有递进的怪物波次与 Boss。':['Progress through monster waves and bosses.','敵の波とボスに挑もう。','몬스터 웨이브와 보스를 상대하세요.']
  ,'普通':['Common','コモン','일반'],'稀有':['Rare','レア','희귀'],'史诗':['Epic','エピック','에픽'],'传奇':['Legendary','レジェンダリー','전설'],'VIP 专属':['VIP Exclusive','VIP専用','VIP 전용'],
  '铁砧':['Anvil','アンビル','앤빌'],'迅影':['Swiftshade','スウィフトシェイド','스위프트셰이드'],'雷暴':['Thunderstorm','サンダーストーム','썬더스톰'],'堡垒':['Bastion','バスティオン','바스티온'],'幻影':['Phantom','ファントム','팬텀'],'量子':['Quantum','クォンタム','퀀텀'],'赤焰':['Redline','レッドライン','레드라인'],'夜巡':['Nightwatch','ナイトウォッチ','나이트워치'],'风暴追猎者':['Stormchaser','ストームチェイサー','스톰체이서'],'巨像':['Colossus','コロッサス','콜로서스'],'天穹':['Firmament','天空','창공'],'王者':['Sovereign','ソブリン','소버린'],
  '安全帽瓜瓜菌':['Hardhat Melon','ヘルメットメロン','안전모 멜론균'],'打工紫球菌':['Worker Purple Orb','働く紫の球菌','일꾼 보라 구균'],'黄嘟嘟球菌':['Yellow Doodle Orb','黄色のぷに菌','노란 통통균'],'旋风蓝螺旋':['Whirlwind Blue Spiral','旋風ブルースパイラル','회오리 블루 스파이럴'],'怒火红刺菌':['Fury Red Thorn','怒りの赤トゲ菌','분노의 붉은 가시균'],'微观大魔王':['Micro Overlord','微小大魔王','마이크로 대마왕'],
  '夕阳赛道':['Sunset Circuit','サンセットサーキット','석양 서킷'],'霓虹都市':['Neon City','ネオンシティ','네온 시티'],'荒漠遗迹':['Desert Ruins','砂漠の遺跡','사막 유적'],'冰封峡谷':['Frozen Canyon','凍結峡谷','얼어붙은 협곡'],'末日核心':['Doomsday Core','終末コア','종말의 핵'],
  '购买':['Purchase','購入','구매'],'解锁':['Unlock','解放','해금'],'升级':['Upgrade','強化','업그레이드'],'改装':['Customize','改造','개조']


  ,'驾驶 · 收割 · 生存':['DRIVE · HARVEST · SURVIVE','走れ・刈れ・生き残れ','질주 · 수확 · 생존'],'NEON GARAGE':['NEON GARAGE','ネオンガレージ','네온 차고'],'沙漠废土':['Desert Wasteland','砂漠の荒野','사막 황무지'],'冰雪基地':['Frozen Base','氷雪基地','설원 기지'],'熔岩核心':['Lava Core','溶岩コア','용암 핵'],'月影基地':['Moonshadow Base','月影基地','달그림자 기지'],'毒雾雨林':['Toxic Rainforest','毒霧の熱帯雨林','독안개 우림'],'轨道遗迹':['Orbital Ruins','軌道遺跡','궤도 유적'],
  '被虫群占领的赛博街区。霓虹招牌还亮着，路面却只剩爪痕。':['A cyber district overrun by monsters. Neon signs still glow above claw-scarred streets.','怪物に占領されたサイバー街区。ネオン看板は輝くが、路面には爪痕が残る。','괴물에게 점령된 사이버 거리. 네온 간판은 빛나지만 도로에는 발톱 자국뿐이다.'],'沙暴下的旧战场，废弃钻塔成了怪物的巢穴。热浪让瞄准变得困难。':['An old battlefield beneath a sandstorm. Abandoned rigs are monster nests, and heat haze disrupts aiming.','砂嵐に覆われた旧戦場。廃坑は怪物の巣となり、熱気で照準が乱れる。','모래폭풍 아래 옛 전장. 버려진 굴착기가 괴물 둥지가 되었고 열기로 조준이 어렵다.'],'极地研究站失控，低温让护甲变脆，而机兵的核心依旧滚烫。':['The polar research station is out of control. The cold weakens armor, but the mech core still burns.','極地研究所が暴走。低温で装甲は脆くなるが、機兵のコアは熱いままだ。','극지 연구소가 통제 불능이다. 추위에 장갑은 약해지고 기계 병기의 핵은 여전히 뜨겁다.'],'地底反应堆熔穿，虫群与机兵在这里同流合污。最后的猎场。':['The underground reactor has melted through. Monsters and mechs unite in the final hunting ground.','地下炉心が溶融し、怪物と機兵が結託した。最後の狩場。','지하 원자로가 녹아내렸다. 괴물과 기계 병기가 손잡은 최후의 사냥터.'],'月面前哨站被怪潮占据，在低重力穹顶下迎战重装菌群。':['A lunar outpost is overrun. Face armored hordes beneath the low-gravity dome.','月面前哨基地が大群に占拠された。低重力ドームで重装菌群に挑め。','달 전초기지가 괴물 떼에 점령됐다. 저중력 돔에서 중장갑 균류와 맞서라.'],'荧光孢子覆盖的丛林迷宫，迅捷突袭者会从浓雾中扑出。':['A maze of glowing spores. Swift raiders leap from the thick fog.','蛍光胞子に覆われた迷宮。濃霧から俊敏な襲撃者が飛び出す。','형광 포자가 뒤덮인 미로. 짙은 안개 속에서 민첩한 습격자가 튀어나온다.'],'失控的轨道能源环绕古老遗迹，最终首领将倾泻毁灭弹幕。':['Unstable orbital energy surrounds ancient ruins. The final boss unleashes a devastating barrage.','不安定な軌道エネルギーが古代遺跡を包む。最後のボスが破滅的な弾幕を放つ。','불안정한 궤도 에너지가 고대 유적을 감싼다. 최종 보스가 파괴적인 탄막을 퍼붓는다.'],
  'HALL OF FAME':['HALL OF FAME','殿堂','명예의 전당'],'关卡解锁':['Level Unlock','ステージ解放','스테이지 해금'],'花费':['Cost','必要コイン','비용'],'金币解锁':['Unlock with Coins','コインで解放','코인으로 해금'],'基础近战':['Basic Melee','基本近接','기본 근접'],'远程投射':['Ranged','遠距離攻撃','원거리 투사'],'重装坦克':['Heavy Tank','重装タンク','중장 탱크'],'空中游击':['Aerial Harasser','空中遊撃','공중 게릴라'],'高速突袭':['Fast Assault','高速突撃','고속 기습'],'终极首领':['Final Boss','最終ボス','최종 보스'],
  '全部改装均为 VIP 专属':['All customization is VIP-only','すべてのカスタマイズはVIP専用','모든 개조는 VIP 전용'],'开通 VIP 后解锁车漆、底盘灯、轮毂、车顶、尾翼、贴花和专属套装。':['Unlock VIP to customize paint, underglow, rims, roof, spoiler, decals, and exclusive presets.','VIPに加入すると、塗装、アンダーライト、ホイール、ルーフ、スポイラー、デカール、専用セットを利用できます。','VIP 가입 시 도색, 하부 조명, 휠, 루프, 스포일러, 데칼 및 전용 세트를 이용할 수 있습니다。'],'开通 VIP':['Get VIP','VIPに加入','VIP 가입'],'全部地图均可直接购买解锁，首张地图免费。':['All maps can be unlocked directly with coins. The first map is free.','すべてのマップをコインで直接解放できます。最初のマップは無料です。','모든 맵을 코인으로 바로 해금할 수 있습니다. 첫 번째 맵은 무료입니다.'],'联机需要 WebSocket 服务。房间内所有怪物、伤害与金币结算都由服务器权威处理。':['Multiplayer requires a WebSocket service. Monsters, damage, and coin rewards are server-authoritative.','オンラインにはWebSocketサービスが必要です。敵、ダメージ、コインの精算はサーバーが管理します。','멀티플레이에는 WebSocket 서비스가 필요합니다. 몬스터, 피해, 코인 정산은 서버가 처리합니다.'],'2–4 人共同抵御怪物波次。所有生命值与击杀数由服务器裁决，怪物血量与金币奖励实时同步。':['Team up with 2–4 players against monster waves. Health, kills, monster HP, and coin rewards sync through the server.','2～4人で怪物の群れに立ち向かおう。HP、撃破数、敵のHP、コイン報酬はサーバーで同期されます。','2~4명이 함께 몬스터 웨이브에 맞서세요. 체력, 처치 수, 몬스터 HP와 코인 보상은 서버에서 동기화됩니다.'],'输入好友分享的房间号码，驾驶你的战车并肩作战。':['Enter a room code shared by a friend and fight together.','友達から共有されたルームコードを入力して、一緒に戦おう。','친구가 공유한 방 코드를 입력하고 함께 싸우세요.'],'复制邀请':['Copy Invite','招待をコピー','초대 복사'],'关卡地图':['Level Maps','ステージマップ','스테이지 맵'],'生命值':['Health','HP','체력'],'Boss':['Boss','ボス','보스']


}

Object.assign(UI_I18N, {
  '终极技能': ['Ultimate', '必殺技', '궁극기'],
  '自定义漆色': ['Custom Paint', 'カスタム塗装', '사용자 지정 도색'],
  '挑选颜色': ['Choose a color', '色を選択', '색상 선택'],
  '已应用自定义车漆': ['Custom paint applied', 'カスタム塗装を適用しました', '사용자 지정 도색 적용됨'],
  '拖动旋转 · 滚轮/双指缩放': ['Drag to rotate · scroll/pinch to zoom', 'ドラッグで回転・スクロール/ピンチでズーム', '드래그 회전 · 스크롤/핀치 확대'],
  '自动旋转': ['Auto rotate', '自動回転', '자동 회전'],
  '缩小预览': ['Zoom out', '縮小', '축소'],
  '放大预览': ['Zoom in', '拡大', '확대'],
  '自定义漆': ['Custom', 'カスタム', '사용자 지정'],
  '幻影·相位超载': ['Phantom · Phase Overdrive', 'ファントム・フェーズオーバードライブ', '팬텀 · 위상 오버드라이브'],
  '进入相位超载，获得短暂护盾与高速状态，并冲击近处敌人。': ['Enter phase overdrive for a brief shield and speed boost, damaging nearby enemies.', '短時間シールドと高速状態を得るフェーズオーバードライブで、近くの敵にダメージを与える。', '잠시 보호막과 속도 증가를 얻는 위상 오버드라이브로 근처 적에게 피해를 줍니다.'],
  '极光·棱镜散射': ['Aurora · Prism Scatter', 'オーロラ・プリズム散射', '오로라 · 프리즘 산란'],
  '棱镜光束依次锁定多名敌人，造成精准能量伤害。': ['Prism beams lock onto multiple enemies in sequence for precise energy damage.', 'プリズムビームが複数の敵を順にロックオンし、精密なエネルギーダメージを与える。', '프리즘 광선이 여러 적을 차례로 조준해 정밀한 에너지 피해를 줍니다.'],
  '霸王·地裂践踏': ['Crusher King · Earthsplitter', 'クラッシャーキング・地割れ踏み', '크러셔 킹 · 대지 분쇄'],
  '重装车身震裂地面，重击并震晕周围敌人，同时获得护盾。': ['Slam the ground to heavily damage and stun nearby enemies while gaining a shield.', '地面を揺るがして周囲の敵に大ダメージとスタンを与え、シールドも得る。', '지면을 강타해 주변 적에게 큰 피해와 기절을 주고 보호막도 얻습니다.'],
  '猎手·光束追杀': ['Hunter · Beam Pursuit', 'ハンター・ビーム追撃', '헌터 · 광선 추격'],
  '追踪并贯穿最多五名近处目标，优先打击最近敌人。': ['Track and pierce up to five nearby targets, prioritizing the closest.', '近くの敵最大5体を追尾して貫通し、最も近い敵を優先する。', '근처 적 최대 5명을 추적 관통하며 가장 가까운 적을 우선 공격합니다.'],
  '焚草·烈焰收割': ['Flame Reaper · Scorching Harvest', 'フレイムリーパー・炎の収穫', '플레임 리퍼 · 화염 수확'],
  '火焰收割波扫过大范围区域，对敌群造成重创。': ['A sweeping wave of fire devastates enemies across a wide area.', '炎の刈り取り波が広範囲を掃き、敵群に大ダメージを与える。', '불꽃 수확 파동이 넓은 범위를 휩쓸어 적 무리에 큰 피해를 줍니다.'],
  '磁暴·电弧牢笼': ['Tesla Storm · Arc Cage', 'テスラストーム・アークケージ', '테슬라 스톰 · 아크 케이지'],
  '电弧锁定多名敌人并使其麻痹，逐个引爆磁暴能量。': ['Arcs lock and paralyze multiple enemies, detonating magnetic energy across them.', '電弧が複数の敵をロックして麻痺させ、磁気エネルギーを連鎖爆発させる。', '전기 아크가 여러 적을 조준해 마비시키고 자기 에너지를 연쇄 폭발시킵니다.'],
  '量子·裂隙收割': ['Quantum · Rift Reaper', 'クォンタム・リフトリーパー', '퀀텀 · 균열 수확자'],
  '撕开近身量子裂隙收割敌群，并短暂提升移动速度。': ['Tear open a nearby quantum rift to harvest enemies and briefly boost movement speed.', '近くに量子の裂け目を開き、敵を刈り取りながら移動速度を一時的に上げる。', '근처에 양자 균열을 열어 적을 쓸어버리고 이동 속도를 잠시 높입니다.'],
  '疾风·破风领域': ['Gale · Windbreaker Field', '疾風・ウィンドブレイク', '질풍 · 돌풍 영역'],
  '高速突进并冲击周围敌人，短暂提升移动与射速。': ['Dash at high speed, damage nearby enemies, and briefly boost movement and fire rate.', '高速で突進して周囲の敵にダメージを与え、移動速度と連射速度を一時的に上げる。', '고속 돌진으로 주변 적에게 피해를 주고 이동 및 발사 속도를 잠시 높입니다.'],
  '铁钻·破阵冲击': ['Anvil · Breach Impact', 'アンビル・突破衝撃', '앤빌 · 진형 돌파'],
  '钻头震荡重击近处敌人并短暂眩晕，同时获得护盾。': ['Slam nearby enemies with a drill shockwave, briefly stun them, and gain a shield.', 'ドリルの衝撃波で近くの敵を攻撃・短時間スタンさせ、シールドを得る。', '드릴 충격파로 근처 적을 강타해 잠시 기절시키고 보호막을 얻습니다.'],
  '蝎尾·毒刺连锁': ['Scorpio · Venom Chain', 'スコーピオ・毒針連鎖', '스콜피오 · 독침 연쇄'],
  '向最多六名近处敌人释放毒刺连锁，造成高额伤害。': ['Chain venom strikes through up to six nearby enemies for heavy damage.', '近くの敵最大6体に毒針を連鎖させ、大ダメージを与える。', '근처 적 최대 6명에게 독침을 연쇄해 큰 피해를 줍니다.'],
  '雷暴·天雷审判': ['Thunder · Thunder Judgment', 'サンダー・雷撃裁き', '썬더 · 천둥 심판'],
  '雷暴覆盖近战场范围，造成伤害并使敌人短暂麻痹。': ['Lightning strikes the nearby battlefield, damaging and briefly paralyzing enemies.', '周囲の戦場に雷を落とし、敵にダメージを与えて一時的に麻痺させる。', '주변 전장에 번개를 내리쳐 적에게 피해를 주고 잠시 마비시킵니다.'],
  '熔核·熔岩喷发': ['Magma · Lava Eruption', 'マグマ・溶岩噴出', '마그마 · 용암 분출'],
  '在周围引发熔岩爆发，对敌群造成重击并短暂震慑。': ['Trigger a lava eruption nearby, dealing heavy damage and briefly staggering enemies.', '周囲で溶岩を噴出させ、敵群に大ダメージを与えて一時的にひるませる。', '주변에 용암 분출을 일으켜 큰 피해를 주고 적을 잠시 경직시킵니다.'],
  '天穹·极光护航': ['Aether · Aurora Escort', 'エーテル・オーロラ護衛', '에테르 · 오로라 호위'],
  '获得强力护盾、修复部分生命并短暂进入超频状态。': ['Gain a powerful shield, restore some health, and briefly enter overdrive.', '強力なシールドを得て体力を回復し、一時的にオーバードライブ状態になる。', '강력한 보호막을 얻고 체력을 회복하며 잠시 오버드라이브 상태가 됩니다.'],
  '深渊·虚无吞噬': ['Abyss · Void Devourer', 'アビス・虚無の捕食', '어비스 · 공허 포식'],
  '虚空吞噬全场敌人，造成巨额伤害并使其停滞。': ['The void consumes all enemies, dealing massive damage and immobilizing them.', '虚無が全ての敵を飲み込み、大ダメージを与えて動きを封じる。', '공허가 모든 적을 삼켜 막대한 피해를 주고 움직임을 봉쇄합니다.'],
})

// Runtime catalogs: values used by definitions are translated without changing save/gameplay IDs.
Object.assign(UI_I18N, {
  '实战性能':['Combat Performance', '戦闘性能', '전투 성능'],
  '模型规格':['Model Specs', 'モデル仕様', '모델 사양'],
  '三角面数':['Triangles', '三角形数', '삼각형 수'],
  '顶点数':['Vertices', '頂点数', '정점 수'],
  '模型大小':['Model Size', 'モデルサイズ', '모델 크기'],
  '晶脉矿洞':['Crystal Caverns', '水晶洞窟', '수정 동굴'],
  '风暴海岸':['Storm Coast', '嵐の海岸', '폭풍 해안'],
  '霓虹港湾':['Neon Harbor', 'ネオン港', '네온 항구'],
  '灰烬火山':['Ash Volcano', '灰の火山', '잿빛 화산'],
  '云端轨道':['Skyrail', '天空軌道', '하늘 궤도'],
  '生化实验区':['Bio Lab', 'バイオ研究所', '생화학 연구소'],
  '赛博沙海':['Cyber Dunes', 'サイバー砂丘', '사이버 사구'],
  '停电都市':['Blackout City', '停電都市', '정전 도시'],
  '远古核心':['Ancient Core', '古代コア', '고대 핵'],
  '终焉边境':['Final Frontier', '最終辺境', '최후의 변경'],
  '晶簇深处回荡着菌群的低语，狭窄矿道里远程怪物格外危险。':['Whispers echo through crystal veins; ranged monsters are especially dangerous in the narrow tunnels.', '結晶鉱脈の奥で菌群の囁きが響く。狭い坑道では遠距離攻撃が特に危険だ。', '수정 광맥 깊숙이 균류의 속삭임이 울린다. 좁은 갱도에서는 원거리 몬스터가 특히 위험하다.'],
  '雷暴席卷废弃海岸，电弧与怪潮在潮湿的黑沙上交织。':['A storm sweeps the abandoned coast as electrical arcs weave through the horde on wet black sand.', '嵐が廃海岸を襲い、濡れた黒砂の上で電弧と大群が交錯する。', '폭풍이 버려진 해안을 휩쓸고 젖은 검은 모래 위에서 전류와 괴물 떼가 뒤엉킨다.'],
  '货柜迷宫与霓虹吊臂之间，港口守卫菌群正围堵战车。':['The harbor guard horde corners your vehicle among container mazes and neon cranes.', 'コンテナ迷路とネオンのクレーンの間で、港を守る菌群が車両を包囲する。', '컨테이너 미로와 네온 크레인 사이에서 항구를 지키는 균류가 전차를 포위한다.'],
  '火山灰遮蔽天空，熔岩裂隙让每一次冲锋都充满危险。':['Volcanic ash darkens the sky; lava fissures make every charge dangerous.', '火山灰が空を覆い、溶岩の裂け目が突撃を危険にする。', '화산재가 하늘을 가리고 용암 균열이 모든 돌진을 위험하게 만든다.'],
  '悬空列车环线失控，飞行怪菌从云层与轨道间突袭。':['The elevated train loop is out of control. Flying fungi attack from clouds and rails.', '高架列車環状線が暴走。飛行菌が雲と線路の間から襲いかかる。', '공중 열차 순환선이 통제 불능이다. 비행 균류가 구름과 궤도 사이에서 기습한다.'],
  '失控的实验室释放了变异菌群，快速敌人与重装怪物同时来袭。':['The lab has unleashed mutated fungi; fast attackers and heavy monsters strike together.', '暴走した研究所から変異菌群が解き放たれた。俊敏な敵と重装怪物が同時に襲う。', '통제 불능 실험실에서 변이 균류가 풀려났다. 빠른 적과 중장갑 괴물이 동시에 공격한다.'],
  '数据风暴横扫无边沙海，电子路标引来的怪潮从四面合围。':['A data storm sweeps the dunes as hordes drawn by electronic beacons close in from all sides.', 'データ嵐が砂丘を横切り、電子標識に引き寄せられた大群が四方から迫る。', '데이터 폭풍이 사막을 휩쓸고 전자 표지에 끌린 괴물 떼가 사방에서 포위한다.'],
  '全城断电后，只有怪物核心发出微光，街巷间危机四伏。':['After a citywide blackout, only monster cores glow faintly. Danger lurks in every street.', '全域停電の後、怪物の核だけがかすかに光る。路地の至る所に危険が潜む。', '도시 전체가 정전된 뒤 몬스터 핵만 희미하게 빛난다. 골목마다 위험이 도사린다.'],
  '沉睡的古代能源核心苏醒，守护它的菌王军团倾巢而出。':['The ancient energy core awakens, and its fungal guardians pour out in force.', '眠っていた古代エネルギーコアが目覚め、守護する菌王軍団が総出で襲う。', '잠들었던 고대 에너지 핵이 깨어나고 수호 균왕 군단이 총출동한다.'],
  '最后的边境防线即将崩溃，迎接最强怪潮与双首领决战。':['The final frontier is about to fall. Face the strongest horde and a double-boss showdown.', '最後の辺境防衛線が崩壊寸前。最強の大群とダブルボス決戦に挑め。', '최후의 변경 방어선이 무너지기 직전이다. 최강의 괴물 떼와 보스 둘을 상대하라.'],

  '普通':['Common','コモン','일반'],'稀有':['Rare','レア','희귀'],'传奇':['Legendary','レジェンダリー','전설'],'VIP 专属':['VIP Exclusive','VIP専用','VIP 전용'],
  '铁砧':['Anvil','アンビル','앤빌'],'疾风':['Gale','ゲイル','질풍'],'蝎尾':['Scorpion Tail','サソリの尾','전갈 꼬리'],'雷暴':['Thunderstorm','サンダーストーム','썬더스톰'],'幻影':['Phantom','ファントム','팬텀'],'熔核':['Magma Core','マグマコア','마그마 코어'],'天穹':['Firmament','天空','창공'],'深渊':['Abyss','深淵','심연'],'旋风极光1号':['Aurora Cyclone 1','オーロラ・サイクロン1号','오로라 사이클론 1호'],'粉碎霸王车':['Crusher King','クラッシャーキング','크러셔 킹'],'疾光激光猎手':['Laser Hunter','レーザーハンター','레이저 헌터'],'烈焰焚草机':['Flame Reaper','フレイムリーパー','플레임 리퍼'],'特斯拉磁暴号':['Tesla Storm','テスラストーム','테슬라 스톰'],'量子收割机':['Quantum Reaper','クォンタムリーパー','퀀텀 리퍼'],
  '街区的老伙计。皮实、可靠，双联机炮从不卡壳。':['A trusty street veteran: durable and reliable, with a twin cannon that never jams.','街の頼れる相棒。頑丈で信頼性が高く、連装機関砲は故障知らず。','거리의 든든한 친구. 튼튼하고 믿음직하며 쌍열 기관포가 멈추지 않습니다.'],'轻量车身配上脉冲激光，靠速度把猎物拖垮。':['A lightweight body and pulse laser wear down prey with speed.','軽量ボディとパルスレーザーで、速度を武器に獲物を追い詰める。','경량 차체와 펄스 레이저로 속도를 앞세워 적을 지치게 합니다.'],'废土改装越野，等离子炮一发就能清空一小片虫群。':['A wasteland-modified off-roader whose plasma cannon clears a patch of the horde in one shot.','荒野仕様のオフロード車。プラズマ砲で敵の一群を一掃する。','황무지 개조 오프로드 차량. 플라즈마 포 한 방으로 적 무리를 쓸어버립니다.'],'移动堡垒。链式闪电会在怪物之间跳跃，重甲让它扛得住围攻。':['A mobile fortress. Chain lightning jumps between monsters, while heavy armor withstands the swarm.','移動要塞。連鎖電撃が敵の間を跳び、重装甲で包囲にも耐える。','이동 요새. 연쇄 번개가 몬스터 사이를 튀고 중장갑이 포위 공격을 버텨냅니다.'],'传奇超跑，相位导弹自动追踪。你只需要负责漂移。':['A legendary supercar with homing phase missiles. Just focus on drifting.','伝説のスーパーカー。位相ミサイルが自動追尾するので、ドリフトに集中しよう。','전설의 슈퍼카. 위상 미사일이 자동 추적하니 드리프트에 집중하세요.'],'移动熔炉。熔岩榴弹抛物线落点，爆炸范围内寸草不生。':['A mobile furnace. Lob lava grenades to scorch everything in the blast zone.','移動炉。溶岩グレネードを放物線状に投げ、爆発範囲を焼き尽くす。','이동 용광로. 용암 수류탄을 포물선으로 던져 폭발 범위를 불태웁니다.'],'VIP 专属反重力战车。轨道炮贯穿一整列目标，护盾替你先扛一轮。':['VIP anti-gravity vehicle. The railgun pierces a line of targets while your shield absorbs a hit.','VIP専用反重力車両。レールガンが敵列を貫き、シールドが攻撃を受け止める。','VIP 전용 반중력 전차. 레일건이 적을 관통하고 보호막이 공격을 막아줍니다.'],'VIP 专属虚空猎手。虚空切割像雨点一样落下，电磁脉冲让虫群停摆。':['VIP void hunter. Void blades rain down while an EMP freezes the swarm.','VIP専用ヴォイドハンター。虚空の刃が降り注ぎ、EMPで敵の動きを止める。','VIP 전용 공허 사냥꾼. 공허 칼날이 쏟아지고 EMP가 적 무리를 멈춥니다.'],'白蓝流线超跑，低风阻车鼻配脉冲轮毂，极速切入怪潮。':['A streamlined white-and-blue supercar with pulse rims that slices into the horde at top speed.','白と青の流線型スーパーカー。低抵抗ノーズとパルスホイールで敵陣へ突入。','흰색과 파란색의 유선형 슈퍼카. 펄스 휠로 괴물 무리를 빠르게 파고듭니다.'],'红色巨轮越野霸王，重装护架和高底盘专为碾压怪潮而生。':['A red monster-truck king with a reinforced cage and high clearance, built to crush hordes.','大型タイヤの赤い王者。頑丈なケージと高い車高で敵を踏み潰す。','붉은 대형 휠 전차. 강화 프레임과 높은 차체로 무리를 짓밟습니다.'],'蓝黑刀锋猎手，双侧能量刃与高速激光锁定前方目标。':['A blue-black blade hunter that locks targets with twin energy blades and rapid lasers.','青黒いブレードハンター。両側のエネルギーブレードと高速レーザーで標的を捉える。','푸른 검은 칼날 사냥꾼. 양쪽 에너지 블레이드와 고속 레이저로 목표를 조준합니다.'],'红黄重型割草收割机，前置齿刃横扫草场与怪群。':['A red-and-gold heavy mower with front cutters that sweep through fields and monster hordes.','赤と黄の重装草刈り機。前部の刃で草地と敵の群れを薙ぎ払う。','빨강과 노랑의 중장 잔디깎이 전차. 전면 톱날로 풀밭과 적 무리를 쓸어버립니다.'],'未来电动重卡，磁暴线圈与蓝色电弧让近身怪群无处可逃。':['A futuristic electric hauler. Magnetic coils and blue arcs leave nearby monsters nowhere to hide.','未来の電動大型車。磁気コイルと青い電弧が近くの敵を逃さない。','미래형 전기 대형 전차. 자기 코일과 푸른 아크가 근접 적을 몰아붙입니다.'],'紫色反重力收割机，量子刀轮与虚空炮撕开怪潮。':['A purple anti-gravity reaper that cuts through hordes with quantum blades and a void cannon.','紫の反重力リーパー。量子ブレードとヴォイド砲で敵の群れを切り裂く。','보라색 반중력 수확기. 양자 블레이드와 공허 포로 적 무리를 가릅니다.'],
  '双联机炮':['Twin Cannon','連装機関砲','쌍열 기관포'],'高射速实弹，稳定输出':['Rapid-fire rounds for steady damage','高連射の実弾で安定した火力','고속 실탄 사격으로 안정적인 피해'],'脉冲激光':['Pulse Laser','パルスレーザー','펄스 레이저'],'极快的能量束，几乎没有弹道下坠':['An extremely fast energy beam with almost no drop','弾道落下がほぼない高速エネルギービーム','탄도 낙하가 거의 없는 초고속 에너지 빔'],'等离子炮':['Plasma Cannon','プラズマ砲','플라즈마 포'],'缓慢的重型能量球，命中后范围灼烧':['A heavy slow orb that burns an area on impact','着弾後に範囲を焼く低速の重エネルギー弾','명중 시 범위를 태우는 느린 중에너지 구체'],'链式闪电':['Chain Lightning','連鎖電撃','연쇄 번개'],'电弧在附近怪物之间跳跃':['Arcs jump between nearby monsters','電撃が近くの敵へ連鎖する','전류가 주변 몬스터 사이로 튑니다'],'相位导弹':['Phase Missile','位相ミサイル','위상 미사일'],'自动追踪最近目标，爆炸溅射':['Homing missiles blast the nearest target and splash nearby enemies','最も近い敵を追尾し、爆発で周囲にもダメージ','가까운 적을 추적해 폭발 피해를 줍니다'],'熔岩榴弹':['Lava Grenade','溶岩グレネード','용암 수류탄'],'抛物线落点，大范围爆炸':['Arcing projectile with a large blast radius','放物線を描き広範囲に爆発','포물선으로 날아가 넓은 범위에 폭발'],'轨道炮':['Railgun','レールガン','레일건'],'超高速弹道，贯穿整条直线':['A supersonic shot that pierces a straight line','超高速弾が一直線上の敵を貫通','초고속 탄환이 일직선상의 적을 관통'],'虚空切割':['Void Cutter','ヴォイドカッター','공허 절단'],'高频虚空弹幕，撕裂护甲':['A rapid void barrage that tears through armor','高頻度の虚空弾幕で装甲を切り裂く','고속 공허 탄막으로 장갑을 찢습니다'],'量子护盾':['Quantum Shield','量子シールド','양자 보호막'],'3 秒内免疫所有伤害':['Become immune to all damage for 3 seconds','3秒間すべてのダメージを無効化','3초 동안 모든 피해에 면역'],'超频驱动':['Overdrive','オーバードライブ','오버드라이브'],'6 秒内射速翻倍、移动更快':['Double fire rate and move faster for 6 seconds','6秒間、連射速度と移動速度が上昇','6초 동안 발사 속도와 이동 속도가 두 배'],'电磁脉冲':['EMP','電磁パルス','전자기 펄스'],'眩晕周围所有怪物 4 秒并造成伤害':['Stun nearby monsters for 4 seconds and deal damage','周囲の敵を4秒間スタンさせ、ダメージを与える','주변 몬스터를 4초 동안 기절시키고 피해를 줍니다'],'纳米修复':['Nano Repair','ナノ修復','나노 수리'],'立刻回复 40% 生命值':['Instantly restore 40% health','HPを即座に40%回復','체력을 즉시 40% 회복'],
  '安全帽瓜瓜菌':['Hardhat Melon','ヘルメットメロン','안전모 멜론균'],'打工紫球菌':['Office Purple Orb','働く紫の球菌','일꾼 보라 구균'],'黄嘟嘟球菌':['Yellow Doodle Orb','黄色のぷに菌','노란 통통균'],'旋风蓝螺旋':['Whirlwind Blue Spiral','旋風ブルースパイラル','회오리 블루 스파이럴'],'怒火红刺菌':['Fury Red Thorn','怒りの赤トゲ菌','분노의 붉은 가시균'],'微观大魔王':['Micro Overlord','微小大魔王','마이크로 대마왕'],
  '快速贴近并撞击战车':['Rush in and ram the vehicle','急接近して車両に体当たり','빠르게 접근해 전차에 돌진'],'保持距离投掷紫色能量团':['Keep distance and throw purple energy orbs','距離を保ち紫色のエネルギー弾を投げる','거리를 유지하며 보라색 에너지 구체를 던짐'],'缓慢逼近并造成重击':['Advance slowly and deliver heavy blows','ゆっくり近づき強打する','천천히 다가와 강하게 공격'],'悬浮绕行并发射蓝色脉冲':['Hover around and fire blue pulses','浮遊しながら旋回して青いパルスを放つ','떠서 선회하며 푸른 펄스를 발사'],'快速冲撞并连续近战':['Charge quickly and attack repeatedly in melee','高速で突進し連続近接攻撃','빠르게 돌진해 연속 근접 공격'],'远程弹幕与近身重击交替':['Alternate ranged barrages and heavy melee strikes','遠距離弾幕と近接強打を交互に繰り出す','원거리 탄막과 근접 강타를 번갈아 사용'],'戴着工地安全帽的瓜瓜菌，爱成群冲上赛道，是最常见的近身威胁。':['A melon-shaped fungus in a hardhat. It swarms the track and is the most common melee threat.','工事用ヘルメットをかぶった菌。群れでコースに押し寄せる、最も一般的な近接の脅威。','안전모를 쓴 멜론균. 무리 지어 트랙으로 몰려드는 가장 흔한 근접 위협입니다.'],'抱着公文包加班到变异的紫球菌，会在中距离发射能量弹骚扰车手。':['An overworked purple orb mutated with its briefcase, firing energy shots from mid-range.','書類かばんを抱えたまま働きすぎて変異した紫の球菌。中距離からエネルギー弾を撃つ。','서류 가방을 든 채 과로해 변이한 보라 구균. 중거리에서 에너지 탄을 발사합니다.'],'圆滚滚的黄色厚皮菌，移动慢但耐打，撞上来时可别被它的可爱外表骗了。':['A round, thick-skinned yellow fungus. Slow but tough—don’t be fooled by its cute look when it charges.','丸くて皮の厚い黄色い菌。動きは遅いが頑丈で、突進の威力は侮れない。','통통하고 두꺼운 노란 균류. 느리지만 튼튼하며 돌진을 귀여운 외모로 판단하지 마세요.'],'旋转的蓝色螺旋菌漂浮在赛道上空，以高速脉冲远程攻击。':['A spinning blue spiral fungus that floats above the track and attacks with fast pulses.','回転する青い螺旋菌。コース上空に浮かび、高速パルスで攻撃する。','회전하는 푸른 나선 균류. 트랙 위를 떠다니며 고속 펄스로 공격합니다.'],'满身尖刺的红色暴脾气，嗅到引擎声就会高速冲锋，别让它包抄。':['A hot-headed red spiky brute that charges at engine noise. Don’t let it flank you.','全身トゲだらけの短気な赤い菌。エンジン音を嗅ぎつけて突進する。包囲させるな。','가시투성이 성난 붉은 괴물. 엔진 소리를 맡으면 돌진하니 포위당하지 마세요.'],'戴着金冠的巨型菌王，统领怪潮并以多发能量弹封锁战场。':['A giant crowned fungus king that commands the horde and locks down the arena with energy barrages.','金冠をかぶった巨大な菌王。敵の群れを率い、連続エネルギー弾で戦場を封鎖する。','황금 왕관을 쓴 거대한 균류 왕. 무리를 지휘하며 에너지 탄막으로 전장을 봉쇄합니다.'],
  '清道夫':['Scavenger','スカベンジャー','청소부'],'击杀 30 只怪物':['Defeat 30 monsters','モンスターを30体倒す','몬스터 30마리 처치'],'拾金者':['Coin Collector','コイン収集家','코인 수집가'],'赚取 800 金币':['Earn 800 coins','コインを800枚獲得','코인 800개 획득'],'巨兽终结者':['Beast Slayer','巨獣スレイヤー','거수 사냥꾼'],'击败 1 个 Boss':['Defeat 1 boss','ボスを1体倒す','보스 1마리 처치'],'改装狂人':['Tuning Maniac','チューニングマニア','튜닝 마니아'],'升级战车属性 2 次':['Upgrade vehicle stats twice','車両性能を2回強化','전차 능력치 2회 업그레이드'],'并肩作战':['Fight Together','共闘','함께 싸우기'],'完成 1 场联机合作':['Complete 1 co-op match','オンライン協力を1回プレイ','온라인 협동 1회 완료'],'关卡征服者':['Level Conqueror','ステージ征服者','스테이지 정복자'],'通关任意关卡 1 次':['Clear any level','任意のステージを1回クリア','아무 스테이지나 1회 클리어'],
  '每日补给':['Daily Supply','デイリー補給','일일 보급'],'每天免费领取一次，登录就有油钱':['Claim once for free each day—fuel money just for logging in','毎日1回無料で受け取り、ログインで燃料代をゲット','매일 무료로 한 번 받아 로그인 보너스를 챙기세요'],'新手启动包':['Starter Pack','スターターパック','초보자 패키지'],'首充双倍，快速解锁第一辆稀有战车':['Double coins on your first purchase; unlock a rare vehicle sooner','初回購入コイン2倍。レア車両を早く解放','첫 구매 코인 두 배, 희귀 전차를 빠르게 해금'],'超载军火箱':['Overload Armory Crate','オーバーロード兵器箱','오버로드 무기 상자'],'一大箱金币，够把传奇战车升上好几级':['A huge coin haul to upgrade a legendary vehicle several levels','伝説車両を数段階強化できる大量コイン','전설 전차를 여러 단계 업그레이드할 만큼 많은 코인'],'传奇车库基金':['Legendary Garage Fund','伝説ガレージ基金','전설 차고 기금'],'顶级金币包，直接瞄准 VIP 专属战车':['The top coin pack, aimed at VIP vehicles','VIP車両を狙える最上級コインパック','VIP 전차를 노릴 수 있는 최고급 코인 패키지'],'VIP 霓虹补给箱':['VIP Neon Supply Crate','VIPネオン補給箱','VIP 네온 보급 상자'],'会员专属每周礼包：1,000 金币基础 + 500 金币赠送':['Weekly member pack: 1,000 coins + 500 bonus','会員限定の週替わりパック：1,000コイン＋500ボーナス','회원 전용 주간 패키지: 코인 1,000개 + 보너스 500개'],'霓虹月卡':['Neon Monthly Pass','ネオン月額パス','네온 월간 패스'],'每天':['Daily','毎日','매일'],'每日':['Daily','毎日','매일'],'首充双倍':['First Purchase Double','初回購入2倍','첫 구매 두 배'],'最受欢迎':['Popular','人気','인기'],'超值':['Best Value','お得','가성비'],'VIP 每周':['VIP Weekly','VIP週替わり','VIP 주간'],'免费':['Free','無料','무료'],'会员免费':['Free for Members','会員無料','회원 무료'],
  '金币商店':['Coin Shop','コインショップ','코인 상점'],'今日已领取':['Claimed Today','本日受取済み','오늘 수령 완료'],'免费领取':['Claim Free','無料で受取','무료 받기'],'今日已签到':['Checked In Today','本日チェックイン済み','오늘 출석 완료'],'每日签到':['Daily Check-in','毎日チェックイン','매일 출석'],'稍后再来':['Come Back Later','後でもう一度','나중에 다시 오세요'],'观看广告':['Watch Ad','広告を見る','광고 보기'],'观看广告 · 看片领金币':['Watch an Ad · Earn Coins','広告視聴・コイン獲得','광고 시청 · 코인 받기'],'关卡地图':['Level Maps','ステージマップ','스테이지 맵'],'地图解锁':['Map Unlock','マップ解放','맵 해금'],'广告剩余':['Ad Remaining','広告終了まで','광고 남은 시간'],'领取':['Claim','受け取る','받기'],'确认购买':['Confirm Purchase','購入確認','구매 확인'],'模拟支付':['Demo Purchase','デモ決済','구매 시뮬레이션'],'确认领取':['Confirm Claim','受取を確認','수령 확인'],'演示版本：不会发起真实支付，也不会扣款。确认后立即到账。':['Demo only: no real payment or charge will occur. Items are credited immediately after confirmation.','デモ版です。実際の決済や請求はありません。確認後すぐに付与されます。','데모 버전입니다. 실제 결제나 청구는 없습니다. 확인하면 즉시 지급됩니다.']
} as Record<string, [string,string,string]>)

const PAINTS = ['#ff5c78', '#ffb020', '#4dffd2', '#7ef9ff', '#ff3df0', '#8a2bff', '#f5f7ff', '#2a2f42']
const NEONS = ['#4dffd2', '#ff3df0', '#ffd35c', '#ff3d3d', '#7ef9ff', '#b06bff']
const VIP_PAINTS = ['#f6d37b', '#e5f2ff', '#ff795f', '#8ef0d3', '#bd8bff', '#222b42']
const VIP_NEONS = ['#ffcf5c', '#ff765e', '#66e8ff', '#b77aff', '#8cffbf']
const VIP_PRESETS: Array<{ id: string; name: string; paint: string; neon: string; rim: Customization['rim']; roof: Customization['roof']; spoiler: Customization['spoiler']; decal: Customization['decal'] }> = [
  { id: 'royal-apex', name: '王者金焰', paint: '#f6d37b', neon: '#b77aff', rim: 'blade', roof: 'antenna', spoiler: 'gt', decal: 'stripes' },
  { id: 'neon-phantom', name: '霓虹幻影', paint: '#222b42', neon: '#66e8ff', rim: 'neon', roof: 'sensor', spoiler: 'wing', decal: 'circuit' },
  { id: 'sunset-drift', name: '落日漂移', paint: '#ff795f', neon: '#ffcf5c', rim: 'offroad', roof: 'none', spoiler: 'duck', decal: 'flame' },
]
const RIMS: Array<{ id: Customization['rim']; name: string }> = [{ id: 'sport', name: '运动轮毂' }, { id: 'offroad', name: '越野轮毂' }, { id: 'blade', name: '刀锋轮毂' }, { id: 'neon', name: '霓虹轮毂' }]
const ROOFS: Array<{ id: Customization['roof']; name: string }> = [{ id: 'none', name: '无' }, { id: 'rack', name: '行李架' }, { id: 'antenna', name: '通讯天线' }, { id: 'sensor', name: '雷达罩' }]
const SPOILERS: Array<{ id: Customization['spoiler']; name: string }> = [{ id: 'none', name: '无' }, { id: 'duck', name: '鸭尾' }, { id: 'gt', name: 'GT 尾翼' }, { id: 'wing', name: '大型扰流翼' }]
const DECALS: Array<{ id: Customization['decal']; name: string }> = [{ id: 'none', name: '无' }, { id: 'stripes', name: '竞速条纹' }, { id: 'flame', name: '烈焰' }, { id: 'circuit', name: '电路' }, { id: 'skull', name: '骷髅' }]

const RARITY_ORDER: Array<CarDef['rarity']> = ['common', 'rare', 'legendary', 'vip']

const ICON = {
  coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ffd35c" stroke="#a86b00" stroke-width="2"/><path d="M12 6.5v11M9.4 9h4.2a2 2 0 0 1 0 4H9.4h4.6a2 2 0 0 1 0 4H9.4" fill="none" stroke="#7a4a00" stroke-width="1.8" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 13.5a7.8 7.8 0 0 0 0-3l1.8-1.3-1.8-3.1-2.1.8a7.7 7.7 0 0 0-2.6-1.5L14.3 3h-3.6l-.4 2.4A7.7 7.7 0 0 0 7.7 6.9l-2.1-.8-1.8 3.1 1.8 1.3a7.8 7.8 0 0 0 0 3l-1.8 1.3 1.8 3.1 2.1-.8a7.7 7.7 0 0 0 2.6 1.5l.4 2.4h3.6l.4-2.4a7.7 7.7 0 0 0 2.6-1.5l2.1.8 1.8-3.1-1.8-1.3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
}

export class Ui {
  screen: Screen = 'boot'
  /** 车库里正在查看的战车（可以是未解锁的）。 */
  viewId = ''
  private readonly root: HTMLElement
  private hudCache = new Map<string, string>()
  private online: OnlineView = { status: 'idle', room: '', role: 'spectator', state: null, message: '' }
  private adRemaining = 0
  private adReward = 0
  private pendingPack: Pack | null = null
  private toastTimer = 0

  constructor(
    private readonly save: SaveStore,
    private readonly audio: Audio,
    private readonly actions: UiActions,
  ) {
    this.root = document.getElementById('ui')!
    this.root.innerHTML = this.template()
    this.root.addEventListener('click', e => this.onClick(e))
    this.root.addEventListener('pointerdown', e => this.onPointerDown(e))
    this.root.addEventListener('input', e => this.onInput(e))
    this.root.addEventListener('change', e => this.onChange(e))
    this.root.addEventListener('change', e => this.onInput(e))
    new MutationObserver(() => this.applyLocale()).observe(this.root, { childList: true, characterData: true, subtree: true })
    window.addEventListener('keydown', e => this.onKey(e))
    this.bindRanges()
    this.refresh()
  }

  // ─── 屏幕与通用 ──────────────────────────────────────────────────────────

  show(screen: Screen): void {
    this.screen = screen
    document.body.classList.toggle('in-title', screen === 'title')
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-screen]')) {
      el.classList.toggle('is-active', el.dataset.screen === screen)
      el.setAttribute('aria-hidden', String(el.dataset.screen !== screen))
    }
    this.root.dataset.active = screen
    document.body.classList.toggle('in-battle', screen === 'hud')
    if (screen === 'garage') this.renderGarage()
    if (screen === 'missions') this.renderMissions()
    if (screen === 'shop') this.renderShop()
    if (screen === 'levels') this.renderLevels()
    if (screen === 'online') this.renderOnline()
    if (screen === 'bestiary') this.renderBestiary()
    if (screen === 'leaderboard') this.renderLeaderboard()
    if (screen === 'settings') { this.refreshSettings(); this.applySettingsLocale() }
    this.refreshCoins()
    this.applyLocale()
  }

  toast(text: string, tone: 'info' | 'good' | 'bad' = 'info'): void {
    text = this.translate(text)
    const el = this.root.querySelector<HTMLElement>('.toast')!
    el.textContent = text
    el.dataset.tone = tone
    el.classList.add('is-active')
    window.clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => el.classList.remove('is-active'), 2400)
  }

  refreshCoins(): void {
    const value = formatCoins(this.save.data.coins)
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-coins]')) el.textContent = value
    const vip = this.root.querySelector<HTMLElement>('[data-vip]')
    if (vip) {
      const active = isVip(this.save.data)
      vip.classList.toggle('is-on', active)
      vip.textContent = active ? 'VIP 已开通' : 'VIP 未开通'
    }
  }

  refresh(): void {
    this.refreshCoins()
    if (this.screen === 'garage') this.renderGarage()
    if (this.screen === 'missions') this.renderMissions()
    if (this.screen === 'shop') this.renderShop()
    if (this.screen === 'levels') this.renderLevels()
    if (this.screen === 'online') this.renderOnline()
    if (this.screen === 'bestiary') this.renderBestiary()
    if (this.screen === 'leaderboard') this.renderLeaderboard()
  }

  // ─── 怪物图鉴 ────────────────────────────────────────────────────────────

  private renderLeaderboard(): void {
    const list = this.root.querySelector<HTMLElement>('.record-list')
    if (!list) return
    const rows = [...this.save.data.records].sort((a,b) => b.kills-a.kills || b.coins-a.coins).slice(0,20)
    list.innerHTML = rows.length ? rows.map((r,i) => `<div class="mission"><b>#${i+1} ${this.translate(r.level)}</b><span><i>${this.translate(r.victory?'胜利':'失败')}</i> · <i>${this.translate('击杀')}</i> ${r.kills} · ${formatCoins(r.coins)} <i>${this.translate('金币')}</i> · Boss ${r.bosses} · <i>${this.translate('连杀')}</i> ×${r.combo}</span></div>`).join('') : '<p class="page-foot">完成对局后，战绩会保存在本机并显示于此。</p>'
  }

  private renderBestiary(): void {
    const grid = this.root.querySelector<HTMLElement>('.bestiary-grid')
    if (!grid) return
    grid.innerHTML = Object.entries(MONSTERS).map(([id, monster]) => `
      <article class="monster-card" style="--monster-color:${monster.color}">
        <div class="monster-art"><span>${monster.icon}</span><small>${id.toUpperCase()}</small></div>
        <div class="monster-info">
          <div class="monster-title"><div><span class="monster-kicker">怪物档案</span><h3>${monster.name}</h3></div><span class="monster-role">${monster.role}</span></div>
          <p class="monster-desc">${monster.description}</p>
          <div class="monster-behavior"><b>攻击方式</b><span>${monster.behavior}</span></div>
          <div class="monster-stats">
            <div><small>生命</small><b>${monster.hp}</b></div>
            <div><small>速度</small><b>${monster.speed}</b></div>
            <div><small>伤害</small><b>${monster.damage}</b></div>
            <div><small>奖励</small><b>${monster.reward}<i> 金币</i></b></div>
          </div>
        </div>
      </article>`).join('')
  }

  // ─── 车库 ────────────────────────────────────────────────────────────────

  private selectedCar(): CarDef {
    return carById(this.viewId || this.save.data.selected)
  }

  private renderGarage(): void {
    const data = this.save.data
    const def = this.selectedCar()
    const owned = data.owned.includes(def.id)
    const up = upgradesFor(data.upgrades[def.id])
    const custom = data.custom[def.id] ?? defaultCustomization(def.paint)
    const stats = carStats(def, up)
    const info = RARITY_INFO[def.rarity]
    const weapon = WEAPONS[def.weapon]
    const skill = carAbility(def)
    const modelStats = CAR_MODEL_STATS[def.id]
    const number = new Intl.NumberFormat(data.language)
    const canAfford = data.coins >= def.price
    const vipLocked = !!def.vipOnly && !isVip(data)
    const list = this.root.querySelector<HTMLElement>('.car-list')!
    list.innerHTML = RARITY_ORDER.map(rarity => {
      const cars = CARS.filter(car => car.rarity === rarity)
      return `<div class="car-group"><h4 style="--rarity:${RARITY_INFO[rarity].color}">${RARITY_INFO[rarity].name}</h4>${cars.map(car => {
        const has = data.owned.includes(car.id)
        const active = car.id === def.id
        return `<button class="car-item${active ? ' is-active' : ''}${has ? '' : ' is-locked'}" data-action="select-car" data-id="${car.id}" style="--rarity:${RARITY_INFO[car.rarity].color}">
          <span class="car-thumb" style="--paint:${data.custom[car.id]?.paint ?? car.paint}"></span>
          <span class="car-meta"><b>${car.name}</b><small>${car.code}</small></span>
          ${has ? (data.selected === car.id ? '<i class="car-tag">使用中</i>' : '') : `<i class="car-lock">${ICON.lock}</i>`}
        </button>`
      }).join('')}</div>`
    }).join('')

    const panel = this.root.querySelector<HTMLElement>('.car-panel')!
    panel.style.setProperty('--rarity', info.color)
    panel.innerHTML = `
      <div class="car-head">
        <div><span class="rarity-chip" style="--rarity:${info.color}">${info.name}</span><h3>${def.name}<small>${def.code}</small></h3></div>
        <div class="car-price">${owned ? '<span class="owned">已拥有</span>' : `<span>${formatCoins(def.price)}</span>${ICON.coin}`}</div>
      </div>
      <p class="car-desc">${def.tagline}</p>
      <div class="weapon-line"><span class="weapon-badge">${weapon.name}</span><span>${weapon.desc}</span></div>
      <div class="performance-heading">${this.translate('实战性能')}</div>
      <div class="stat-rows">
        ${this.statRow(def, up.speed, 'speed', '速度', stats.maxSpeed.toFixed(1), '#4dffd2')}
        ${this.statRow(def, up.attack, 'attack', '攻击力', `×${stats.damageMul.toFixed(2)}`, '#ff5c78')}
        ${this.statRow(def, up.armor, 'armor', '护甲', `${stats.maxHp} HP`, '#ffb020')}
      </div>
      ${modelStats ? `<div class="car-model-spec"><b>${this.translate('模型规格')}</b><span>${this.translate('三角面数')} <strong>${number.format(modelStats.triangles)}</strong></span><span>${this.translate('顶点数')} <strong>${number.format(modelStats.vertices)}</strong></span><span>${this.translate('模型大小')} <strong>${(modelStats.bytes / 1048576).toFixed(2)} MB</strong></span></div>` : ''}
      <div class="skill-line"><b>${this.translate('终极技能')} · ${this.translate(skill.name)}</b><span>${this.translate(skill.desc)}</span></div>
      <div class="car-actions">
        ${owned
          ? `<button class="btn btn-small btn-primary" data-action="select-use" data-id="${def.id}" ${data.selected === def.id ? 'disabled' : ''}>${data.selected === def.id ? '当前出战' : '选择出战'}</button>
             <button class="btn btn-small" data-action="go" data-id="levels">前往关卡</button>`
          : vipLocked
            ? `<button class="btn btn-small btn-primary" data-action="go" data-id="shop">开通 VIP 解锁</button>`
            : `<button class="btn btn-small btn-primary" data-action="unlock-car" data-id="${def.id}" ${canAfford ? '' : 'disabled'}>${canAfford ? `解锁 · ${formatCoins(def.price)}` : '金币不足'}</button>`}
      </div>
      ${owned ? this.customBar(def, custom) : ''}
    `
    this.refreshCoins()
  }

  private statRow(def: CarDef, level: number, stat: 'speed' | 'attack' | 'armor', label: string, value: string, color: string): string {
    const baseCost = upgradeCost(def, level)
    const cost = isVip(this.save.data) ? Math.max(1, Math.round(baseCost * 0.85)) : baseCost
    const maxed = level >= 10
    const affordable = this.save.data.coins >= cost
    const bars = Array.from({ length: 10 }, (_, i) => `<i class="${i < level ? 'on' : ''}" style="--c:${color}"></i>`).join('')
    return `<div class="stat-row">
      <div class="stat-label"><b>${label}</b><small>Lv.${level} · ${value}</small></div>
      <div class="stat-bars">${bars}</div>
      <button class="up-btn" data-action="upgrade" data-id="${def.id}" data-stat="${stat}" ${maxed || !affordable ? 'disabled' : ''}>
        ${maxed ? 'MAX' : `<span>+</span>${formatCoins(cost)}`}
      </button>
    </div>`
  }

  private customBar(def: CarDef, custom: Customization): string {
    const vip = isVip(this.save.data)
    if (!vip) return `<div class="custom-bar vip-locked-custom"><div class="vip-custom-callout"><div><b>全部改装均为 VIP 专属</b><small>开通 VIP 后解锁车漆、底盘灯、轮毂、车顶、尾翼、贴花和专属套装。</small></div><button class="btn btn-small btn-primary" data-action="go" data-id="shop">开通 VIP</button></div></div>`
    const swatches = (items: string[], current: string, field: 'paint' | 'neon', premium = false) =>
      items.map(color => `<button class="swatch${color === current ? ' is-on' : ''}${premium ? ' vip-swatch' : ''}" style="--c:${color}" data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${color}" aria-label="${premium ? 'VIP ' : ''}${color}"></button>`).join('')
    const seg = (items: Array<{ id: string; name: string }>, current: string, field: 'rim' | 'roof' | 'spoiler' | 'decal', label: string) =>
      `<div class="custom-row"><span>${label}</span><div class="seg seg-small">${items.map(item => `<button data-action="custom" data-id="${def.id}" data-field="${field}" data-value="${item.id}" aria-pressed="${item.id === current}">${item.name}</button>`).join('')}</div></div>`
    return `<div class="custom-bar">
      <div class="custom-row"><span>车漆</span><div class="swatches">${swatches(PAINTS, custom.paint, 'paint')}</div></div>
      <div class="custom-row"><span>底盘灯</span><div class="swatches">${swatches(NEONS, custom.neon, 'neon')}</div></div>
      ${vip
        ? `<div class="vip-custom-panel"><b>VIP 专属整车改装</b><div class="custom-row"><span>珍藏漆</span><div class="swatches">${swatches(VIP_PAINTS, custom.paint, 'paint', true)}</div></div><div class="custom-row"><span>自定义漆</span><label class="custom-color-control"><input type="color" data-custom-paint data-id="${def.id}" value="${custom.paint}" aria-label="自定义漆色"><small>${this.translate('挑选颜色')}</small></label></div><div class="custom-row"><span>能量灯</span><div class="swatches">${swatches(VIP_NEONS, custom.neon, 'neon', true)}</div></div><div class="vip-preset-grid">${VIP_PRESETS.map(preset => `<button class="vip-preset" data-action="vip-preset" data-id="${def.id}" data-preset="${preset.id}" style="--preset:${preset.paint}"><i></i><span>${preset.name}</span><small>一键套用</small></button>`).join('')}</div></div>`
        : `<div class="vip-custom-callout"><div><b>解锁 VIP 专属调校</b><small>珍藏车漆与赛道能量灯效，随心搭配你的战车</small></div><button class="btn btn-small btn-primary" data-action="go" data-id="shop">开通 VIP</button></div>`}
      ${seg(RIMS, custom.rim, 'rim', '轮毂')}
      ${seg(ROOFS, custom.roof, 'roof', '车顶')}
      ${seg(SPOILERS, custom.spoiler, 'spoiler', '尾翼')}
      ${seg(DECALS, custom.decal, 'decal', '贴花')}
    </div>`
  }

  // ─── 关卡 ────────────────────────────────────────────────────────────────

  private renderLevels(): void {
    const data = this.save.data
    const grid = this.root.querySelector<HTMLElement>('.level-grid')!
    grid.innerHTML = LEVELS.map(level => {
      const unlocked = data.levelUnlocks.includes(level.id)
      const stars = data.levelStars[level.id] ?? 0
      const best = data.levelBest[level.id] ?? 0
      return `<button class="level-card${unlocked ? '' : ' is-locked'}" data-action="${unlocked ? 'start-level' : 'unlock-level'}" data-id="${level.id}" style="--accent:${level.theme.accent};--accent2:${level.theme.accent2};--ground:${level.theme.ground}">
        <span class="level-sky"></span>
        <span class="level-body">
          <span class="level-diff">${'◆'.repeat(level.difficulty)}</span>
          <b>${level.name}</b><small>${level.code}</small>
          <em>${level.desc}</em>
          <span class="level-foot"><span>${level.waves.length} 波 · Boss</span><span class="level-reward">${ICON.coin}${formatCoins(level.reward)}</span></span>
          <span class="level-stars">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}">${ICON.star}</i>`).join('')}${best ? `<small>最佳 ${formatTime(best)}</small>` : ''}</span>
        </span>
        ${unlocked ? '' : `<span class="level-lock">${ICON.lock}<small>花费 ${formatCoins(level.unlockCost)} 金币解锁</small></span>`}
      </button>`
    }).join('')
  }

  // ─── 任务 ────────────────────────────────────────────────────────────────

  private renderMissions(): void {
    const data = this.save.data
    const list = this.root.querySelector<HTMLElement>('.mission-list')!
    list.innerHTML = MISSIONS.map(mission => {
      const progress = missionProgress(data, mission)
      const claimed = missionClaimed(data, mission)
      const done = progress >= mission.target
      const pct = Math.round((progress / mission.target) * 100)
      return `<div class="mission${claimed ? ' is-claimed' : ''}">
        <div class="mission-icon">${mission.metric === 'bosses' ? '☠' : mission.metric === 'coins' ? '◈' : mission.metric === 'online' ? '⚑' : mission.metric === 'upgrades' ? '⚙' : '✦'}</div>
        <div class="mission-main">
          <div class="mission-top"><b>${mission.name}</b><span>${mission.desc}</span></div>
          <div class="progress"><i style="width:${pct}%"></i><small>${progress}/${mission.target}</small></div>
        </div>
        <button class="claim-btn" data-action="claim" data-id="${mission.id}" ${claimed || !done ? 'disabled' : ''}>${claimed ? '已领取' : done ? `领取 ${mission.reward}` : `${mission.reward}`}${ICON.coin}</button>
      </div>`
    }).join('')
  }

  // ─── 商店 ────────────────────────────────────────────────────────────────

  private renderShop(): void {
    const data = this.save.data
    const grid = this.root.querySelector<HTMLElement>('.shop-grid')!
    const dailyReady = Date.now() - data.dailyGiftAt > 20 * 3600_000
    const vip = isVip(data)
    grid.innerHTML = PACKS.map(pack => {
      const free = pack.free
      const vipPackReady = data.vipPackAt === 0 || Date.now() - data.vipPackAt >= 7 * 86_400_000
      const unavailable = pack.vip && !vip
      const disabled = unavailable || (pack.oncePerWeek ? !vipPackReady : free && !dailyReady)
      const total = pack.coins + pack.bonus
      const buttonLabel = unavailable ? '仅限 VIP' : pack.oncePerWeek && !vipPackReady ? '冷却中 · 每 7 天一次' : disabled ? '今日已领取' : free ? '免费领取' : pack.price
      return `<div class="pack${pack.tag ? ' is-featured' : ''}${free ? ' is-free' : ''}${pack.vip ? ' is-vip-pack' : ''}" style="--tag:${pack.vip ? '#ffcf5c' : free ? '#4dffd2' : pack.id === 'legend' ? '#ff3df0' : '#ffb020'}">
        ${pack.tag ? `<span class="pack-tag">${pack.tag}</span>` : ''}
        <div class="pack-art">${free ? '🎁' : pack.id === 'legend' ? '👑' : pack.id === 'mega' ? '📦' : '💎'}</div>
        <b>${pack.name}</b>
        <p>${pack.desc}</p>
        <div class="pack-coins">${ICON.coin}<span>${formatCoins(total)}</span>${pack.bonus ? `<em>+${formatCoins(pack.bonus)} 赠送</em>` : ''}</div>
        <button class="btn btn-small ${free ? '' : 'btn-primary'}" data-action="buy-pack" data-id="${pack.id}" ${disabled ? 'disabled' : ''}>${buttonLabel}</button>
      </div>`
    }).join('')
    const side = this.root.querySelector<HTMLElement>('.shop-side')!
    const vipCheckedToday = data.vipDailyAt > 0 && todayKey(data.vipDailyAt) === todayKey()
    const adReady = Date.now() - data.adAt > 120_000
    side.innerHTML = `
      <div class="side-card vip-card${vip ? ' is-on' : ''}">
        <span class="vip-badge">VIP</span>
        <b>${MONTHLY.name}</b>
        <p>${MONTHLY.desc}</p>
        <small>${vip ? `会员有效至 ${new Date(data.vipUntil).toLocaleDateString('zh-CN')}` : '未开通'}</small>
        <button class="btn btn-small btn-primary" data-action="buy-monthly" ${vip ? 'disabled' : ''}>${vip ? '已开通' : `${MONTHLY.price} 订阅`}</button>
        ${vip ? `<button class="btn btn-small vip-daily-btn" data-action="claim-vip-daily" ${vipCheckedToday ? 'disabled' : ''}>${vipCheckedToday ? '今日已签到' : `每日签到 +${MONTHLY.daily} 金币`}</button>` : ''}
      </div>
      <div class="side-card ad-card">
        <span class="ad-badge">NEON RUSH</span>
        <video class="ad-card-video" src="${import.meta.env.BASE_URL}video/vip-ad.mp4" autoplay muted loop playsinline preload="metadata" aria-label="NEON RUSH 霓虹战车广告预览"></video>
        <b>专属广告 · 看片领金币</b>
        <p>观看一段 15 秒的品牌广告，立即获得 ${180} 金币。</p>
        <button class="btn btn-small" data-action="watch-ad" ${adReady ? '' : 'disabled'}>${adReady ? '观看广告' : '稍后再来'}</button>
      </div>
      <div class="side-card small-note">
        <b>商业模式说明</b>
        <p>免费下载 · 游戏内购买 · 月卡订阅 · 激励广告。演示版本中的支付与广告均为模拟流程，不会产生真实扣费。</p>
      </div>`
  }

  // ─── 联机 ────────────────────────────────────────────────────────────────

  setOnline(view: OnlineView): void {
    this.online = view
    if (this.screen === 'online') this.renderOnline()
  }

  private renderOnline(): void {
    const box = this.root.querySelector<HTMLElement>('.online-body')!
    const view = this.online
    const data = this.save.data
    if (view.status === 'lobby') {
      const seats = view.state?.seats
      const players = SEATS.map(seat => {
        const info = seats?.[seat]
        const me = view.role === seat
        return `<div class="lobby-seat${info?.connected ? ' is-on' : ''}${me ? ' is-me' : ''}">
          <span class="seat-dot" style="--seat:${SEAT_COLORS[seat]}"></span>
          <b>${info?.connected ? sanitizeName(info.name) || `车手 ${seat.slice(1)}` : '等待加入'}</b>
          <small>${info?.connected ? carById(info.car).name : '—'}</small>
          ${me ? '<i>你</i>' : ''}
        </div>`
      }).join('')
      const isHost = view.role === 'p1'
      box.innerHTML = `
        <div class="lobby">
          <div class="lobby-head">
            <span class="live-dot"></span>
            <div><small>房间号码</small><b class="room-code">${view.room}</b></div>
            <button class="btn btn-small" data-action="copy-invite">复制邀请链接</button>
          </div>
          <div class="lobby-seats">${players}</div>
          <div class="lobby-car">当前战车：<b>${carById(data.selected).name}</b><span class="rarity-chip" style="--rarity:${RARITY_INFO[carById(data.selected).rarity].color}">${RARITY_INFO[carById(data.selected).rarity].name}</span></div>
          <div class="lobby-actions">
            <button class="btn btn-primary" data-action="start-online" ${isHost ? '' : 'disabled'}>${isHost ? '开始狩猎' : '等待房主开始'}</button>
            <button class="btn" data-action="leave-room">离开房间</button>
          </div>
          <p class="lobby-note">2–4 人共同抵御怪物波次。所有生命值与击杀数由服务器裁决，怪物血量与金币奖励实时同步。</p>
        </div>`
      return
    }
    if (view.status === 'connecting' || view.status === 'reconnecting') {
      box.innerHTML = `<div class="online-wait"><span class="spinner"></span><b>正在连接联机服务…</b><p>${view.message || '正在读取房间配置'}</p><button class="btn btn-small" data-action="leave-room">取消</button></div>`
      return
    }
    box.innerHTML = `
      <div class="online-grid">
        <div class="online-card">
          <span class="online-icon">🏠</span>
          <b>创建房间</b>
          <p>生成 6 位房间号码，邀请好友输入号码加入你的狩猎小队。</p>
          <button class="btn btn-primary" data-action="create-room">创建房间</button>
        </div>
        <div class="online-card">
          <span class="online-icon">🔑</span>
          <b>加入好友房间</b>
          <p>输入好友分享的房间号码，驾驶你的战车并肩作战。</p>
          <div class="join-row"><input class="room-input" type="text" maxlength="8" placeholder="房间号码" autocomplete="off" spellcheck="false" autocapitalize="characters"><button class="btn btn-small" data-action="join-room">加入</button></div>
        </div>
      </div>
      ${view.status === 'error' ? `<p class="online-error">${view.message}</p>` : ''}
      ${view.status === 'unavailable' ? `<p class="online-error">联机服务尚未配置或不可达。请确认服务器已启动，或稍后再试。</p>` : ''}
      <p class="online-foot">联机需要 WebSocket 服务。房间内所有怪物、伤害与金币结算都由服务器权威处理。</p>`
  }

  // ─── 战斗 HUD ────────────────────────────────────────────────────────────

  updateHud(view: HudView): void {
    const hpPct = Math.max(0, Math.min(100, (view.hp / Math.max(1, view.maxHp)) * 100))
    const bar = this.root.querySelector<HTMLElement>('.hp-fill')!
    bar.style.width = `${hpPct}%`
    bar.dataset.low = String(hpPct < 30)
    this.set('hp-text', `${Math.ceil(view.hp)} / ${view.maxHp}`)
    this.set('coin-hud', formatCoins(view.coins))
    this.set('wave', view.online ? this.waveLabel(view.wave, view.waveTotal) : `${this.translate(view.levelName)} · ${this.waveLabel(Math.min(view.wave, view.waveTotal), view.waveTotal)}`)
    this.set('kills', String(view.kills))
    this.set('skill-name', view.skill)
    const skillBtn = this.root.querySelector<HTMLElement>('.touch-btn.skill')!
    skillBtn.style.setProperty('--cd', `${Math.round(view.skillCooldown * 100)}%`)
    const dashBtn = this.root.querySelector<HTMLElement>('.touch-btn.dash')!
    dashBtn.style.setProperty('--cd', `${Math.round(view.dashCooldown * 100)}%`)
    const combo = this.root.querySelector<HTMLElement>('.combo')!
    combo.classList.toggle('is-on', view.combo > 1)
    if (view.combo > 1) combo.innerHTML = `<b>×${view.combo}</b><span>${this.translate('连杀')}</span>`
    const shield = this.root.querySelector<HTMLElement>('.hud-shield')!
    shield.classList.toggle('is-on', view.shield)
    const boss = this.root.querySelector<HTMLElement>('.boss-bar')!
    if (view.boss && view.boss.hp > 0) {
      boss.classList.add('is-on')
      this.set('boss-name', '灭世机兵 · 泰坦')
      const fill = boss.querySelector<HTMLElement>('.boss-fill')!
      fill.style.width = `${Math.max(0, (view.boss.hp / view.boss.maxHp) * 100)}%`
    } else boss.classList.remove('is-on')
    const online = this.root.querySelector<HTMLElement>('.hud-online')!
    online.classList.toggle('is-on', view.online)
    if (view.online) {
      const players = this.root.querySelector<HTMLElement>('.player-list')!
      const html = view.players.map(player => `<div class="player-row${player.seat === view.seat ? ' is-me' : ''}${player.alive ? '' : ' is-down'}">
        <span class="seat-dot" style="--seat:${SEAT_COLORS[player.seat as Seat] ?? '#fff'}"></span>
        <b>${sanitizeName(player.name) || player.seat}</b>
        <span class="mini-hp"><i style="width:${Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100))}%"></i></span>
        <small>${player.alive ? Math.ceil(player.hp) : '复活中'}</small>
      </div>`).join('')
      if (players.innerHTML !== html) players.innerHTML = html
      const rank = this.root.querySelector<HTMLElement>('.leader-list')!
      const sorted = [...view.players].sort((a, b) => b.kills - a.kills)
      const rankHtml = sorted.map((player, i) => `<div class="leader-row${player.seat === view.seat ? ' is-me' : ''}"><i>${i + 1}</i><b>${sanitizeName(player.name) || player.seat}</b><span>${player.kills}</span></div>`).join('')
      if (rank.innerHTML !== rankHtml) rank.innerHTML = rankHtml
    }
  }

  // ─── 弹窗 ────────────────────────────────────────────────────────────────

  showPause(): void {
    this.modal(`<h2 class="modal-title">已暂停</h2><p class="modal-note">${this.online.status === 'lobby' ? '联机对局仍在服务器上继续。' : '喘口气，猎场不会跑。'}</p>
      <nav class="menu">
        <button class="btn btn-primary" data-action="resume">继续战斗</button>
        <button class="btn" data-action="restart">重新开始</button>
        <button class="btn" data-action="quit">退出战斗</button>
      </nav>`)
  }

  showResults(result: ResultView): void {
    const stars = Array.from({ length: 3 }, (_, i) => `<i class="${i < result.stars ? 'on' : ''}">${ICON.star}</i>`).join('')
    const vip = isVip(this.save.data)
    const vipCheckedToday = this.save.data.vipDailyAt > 0 && todayKey(this.save.data.vipDailyAt) === todayKey()
    this.modal(`<div class="result ${result.victory ? 'is-win' : 'is-lose'}">
      <span class="result-kicker">${result.online ? '联机合作结束' : result.levelName}</span>
      <h2 class="modal-title">${result.victory ? '狩猎完成' : '战车被击毁'}</h2>
      ${result.online ? '' : `<div class="result-stars">${stars}</div>`}
      <div class="result-stats">
        <div><b>${result.kills}</b><span>击杀</span></div>
        <div><b>${result.bossKills}</b><span>Boss</span></div>
        <div><b>×${result.combo}</b><span>最高连杀</span></div>
        <div><b>${formatTime(result.seconds)}</b><span>用时</span></div>
      </div>
      <div class="result-coins">${ICON.coin}<b>+${formatCoins(result.coins)}</b><span>本局金币</span></div>
      <div class="vip-result-ad${vip ? ' is-member' : ''}">
        <video class="vip-ad-video" src="${import.meta.env.BASE_URL}video/vip-ad.mp4" controls autoplay muted loop playsinline preload="auto" aria-label="15 秒 VIP 战车推广广告"></video>
        <div class="vip-result-copy"><span>${vip ? 'VIP 车手专属补给' : '赛后专属推荐 · VIP'}</span><b>${vip ? '每日签到，补满金币再出发' : '解锁 VIP 专属战车改装'}</b><p>${vip ? `会员每日签到可领取 ${MONTHLY.daily} 金币，记得来车库领取。` : `珍藏涂装、能量灯和整车套装，还有 VIP 专属战车；每日签到可领 ${MONTHLY.daily} 金币。`}</p></div>
        <div class="vip-result-actions">${vip
          ? `<button class="btn btn-small btn-primary" data-action="claim-vip-daily" ${vipCheckedToday ? 'disabled' : ''}>${vipCheckedToday ? '今日已签到' : `领取 +${MONTHLY.daily} 金币`}</button>`
          : `<button class="btn btn-small btn-primary" data-action="buy-monthly">${MONTHLY.price} 开通 VIP · 模拟</button>`}
          <button class="btn btn-small btn-ghost" data-action="toggle-ad-sound">开启声音</button>
          <button class="btn btn-small btn-ghost" data-action="dismiss-vip-ad">稍后再说</button></div>
        <small>${vip ? 'VIP 每日签到限领一次。' : '演示版本：购买不会产生真实扣费。广告自动播放为静音，点“开启声音”可播放音轨。'}</small>
      </div>
      <nav class="menu menu-row">
        <button class="btn btn-primary" data-action="again">再来一局</button>
        <button class="btn" data-action="quit">返回车库</button>
      </nav>
    </div>`)
  }

  hideModal(): void {
    const el = this.root.querySelector<HTMLElement>('.modal-layer')!
    el.classList.remove('is-active')
    el.innerHTML = ''
    this.pendingPack = null
  }

  /** 模拟内购确认：显示礼包内容与演示支付说明。 */
  confirmPurchase(pack: Pack): void {
    this.pendingPack = pack
    const total = pack.coins + pack.bonus
    this.modal(`<h2 class="modal-title">确认购买</h2>
      <div class="purchase">
        <div class="purchase-art">${pack.id === 'legend' ? '👑' : pack.id === 'mega' ? '📦' : '💎'}</div>
        <b>${pack.name}</b>
        <p>${pack.desc}</p>
        <div class="purchase-coins">${ICON.coin}<span>${formatCoins(total)}</span></div>
        <div class="purchase-price">${pack.price}</div>
      </div>
      <p class="modal-note">演示版本：不会发起真实支付，也不会扣款。确认后立即到账。</p>
      <nav class="menu menu-row"><button class="btn btn-primary" data-action="confirm-buy">${pack.free ? '确认领取' : '模拟支付'}</button><button class="btn" data-action="close-modal">取消</button></nav>`)
  }

  /** 专属激励广告：视频完整播放后领取金币。 */
  showAd(reward: number): void {
    this.adReward = reward
    this.adRemaining = 15
    this.modal(`<div class="ad-modal">
      <span class="ad-brand">NEON RUSH</span>
      <h2 class="modal-title">霓虹狂飙</h2>
      <video class="reward-ad-video" src="${import.meta.env.BASE_URL}video/vip-ad.mp4" autoplay muted playsinline preload="auto" aria-label="NEON RUSH 15 秒品牌广告"></video>
      <div class="ad-playback-controls"><button class="btn btn-small btn-ghost" data-action="toggle-ad-sound">开启声音</button><div class="ad-playback-fallback" hidden><button class="btn btn-small" data-action="play-reward-ad">点击播放广告</button></div></div>
      <p class="ad-note" aria-live="polite">完整观看视频后即可领取金币。</p>
      <div class="ad-foot"><span class="ad-timer">广告剩余 <b>15</b> 秒</span><button class="btn btn-small" data-action="claim-ad" disabled>领取 ${reward} 金币</button></div>
    </div>`)
    this.bindRewardAdPlayback()
  }

  private bindRewardAdPlayback(): void {
    const video = this.root.querySelector<HTMLVideoElement>('.reward-ad-video')
    if (!video) return
    const timer = this.root.querySelector<HTMLElement>('.ad-timer b')
    const status = this.root.querySelector<HTMLElement>('.ad-note')
    const claim = this.root.querySelector<HTMLButtonElement>('[data-action="claim-ad"]')
    const fallback = this.root.querySelector<HTMLElement>('.ad-playback-fallback')
    const showFallback = (message: string): void => {
      if (status) status.textContent = message
      if (fallback) fallback.hidden = false
    }

    video.addEventListener('timeupdate', () => {
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 15
      this.adRemaining = Math.ceil(Math.max(0, duration - video.currentTime))
      if (timer) timer.textContent = String(this.adRemaining)
    })
    video.addEventListener('ended', () => {
      this.adRemaining = 0
      if (timer) timer.textContent = '0'
      if (status) status.textContent = '广告已播放完成，可以领取金币。'
      if (claim) claim.disabled = false
    })
    video.addEventListener('error', () => showFallback('广告视频暂时无法加载，请检查网络后重试。'))

    void video.play().then(() => {
      if (fallback) fallback.hidden = true
    }).catch(() => showFallback('自动播放受限，请点击下方按钮开始观看。'))
  }

  private playRewardAd(): void {
    const video = this.root.querySelector<HTMLVideoElement>('.reward-ad-video')
    if (!video) return
    const status = this.root.querySelector<HTMLElement>('.ad-note')
    const fallback = this.root.querySelector<HTMLElement>('.ad-playback-fallback')
    video.currentTime = 0
    void video.play().then(() => {
      if (fallback) fallback.hidden = true
      if (status) status.textContent = '完整观看视频后即可领取金币。'
    }).catch(() => {
      if (status) status.textContent = '广告暂时无法播放，请稍后重试。'
      if (fallback) fallback.hidden = false
    })
  }

  private modal(html: string): void {
    const el = this.root.querySelector<HTMLElement>('.modal-layer')!
    el.innerHTML = `<div class="modal-backdrop"></div><div class="modal">${html}</div>`
    el.classList.add('is-active')
  }

  // ─── 设置 ────────────────────────────────────────────────────────────────

  refreshSettings(): void {
    const data = this.save.data
    for (const input of this.root.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
      const key = input.name as 'musicVolume' | 'sfxVolume'
      input.value = String(data[key])
      this.fillRange(input)
    }
    const lang = this.root.querySelector<HTMLSelectElement>('[name=language]')
    if (lang) lang.value = data.language
    for (const button of this.root.querySelectorAll<HTMLElement>('.toggle')) {
      const key = button.dataset.setting as 'muted' | 'reducedMotion' | 'touchVibration' | 'touchSfx'
      button.setAttribute('aria-pressed', String(data[key]))
    }
    for (const button of this.root.querySelectorAll<HTMLElement>('.seg[data-setting="quality"] button')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === data.quality))
    }
  }

  private applyLocale(): void {
    const lang = this.save.data.language
    const walker = document.createTreeWalker(this.root, NodeFilter.SHOW_TEXT)
    let node: Node | null
    while ((node = walker.nextNode())) {
      const original = node.textContent ?? ''
      const trimmed = original.trim()
      const translated = this.translate(trimmed, lang)
      if (translated !== trimmed) node.textContent = original.replace(trimmed, translated)
    }
    const previewLabels: Record<string, string> = { 'zoom-out': '缩小预览', 'zoom-in': '放大预览', spin: '自动旋转' }
    for (const button of this.root.querySelectorAll<HTMLElement>('[data-preview-action]')) {
      const label = previewLabels[button.dataset.previewAction ?? '']
      if (label) button.setAttribute('aria-label', this.translate(label, lang))
    }
    const paintPicker = this.root.querySelector<HTMLElement>('[data-custom-paint]')
    if (paintPicker) paintPicker.setAttribute('aria-label', this.translate('自定义漆色', lang))
    document.documentElement.lang = lang
  }

  translateText(text: string): string {
    return this.translate(text)
  }

  private translate(text: string, lang = this.save.data.language): string {
    const reverse = new Map<string, string>()
    for (const [zh, variants] of Object.entries(UI_I18N)) {
      reverse.set(zh, zh)
      for (const value of variants) if (!reverse.has(value)) reverse.set(value, zh)
    }
    const source = reverse.get(text) ?? text
    if (lang === 'zh-CN') return source
    const translation = UI_I18N[source]
    const localeIndex = lang === 'en-US' ? 0 : lang === 'ja-JP' ? 1 : 2
    if (translation) return translation[localeIndex]
    const n = '(\\d[\\d,]*)'
    const cases: Array<[RegExp, (a: string) => string[]]> = [
      [new RegExp(`^任务完成，获得 ${n} 金币$`), a => [`Mission complete: ${a} coins earned`, `ミッション達成：コイン${a}枚獲得`, `임무 완료: 코인 ${a}개 획득`]],
      [new RegExp(`^获得 ${n} 金币$`), a => [`Earned ${a} coins`, `コイン${a}枚獲得`, `코인 ${a}개 획득`]],
      [new RegExp(`^解锁需要 ${n} 金币$`), a => [`Unlock costs ${a} coins`, `解放にはコイン${a}枚が必要`, `해금에 코인 ${a}개 필요`]],
      [new RegExp(`^已签到 \+${n} 金币$`), a => [`Checked in: +${a} coins`, `チェックイン報酬：+${a}コイン`, `출석 보상: 코인 +${a}개`]],
    ]
    for (const [pattern, build] of cases) { const match = pattern.exec(source); if (match) return build(match[1])[localeIndex] }
    return text
  }

  private waveLabel(wave: number, total: number): string {
    const lang = this.save.data.language
    return lang === 'en-US' ? `Wave ${wave} / ${total}` : lang === 'ja-JP' ? `ウェーブ ${wave} / ${total}` : lang === 'ko-KR' ? `웨이브 ${wave} / ${total}` : `第 ${wave} / ${total} 波`
  }

  private applySettingsLocale(): void {
    const en = this.save.data.language === 'en-US'
    const ja = this.save.data.language === 'ja-JP'
    const ko = this.save.data.language === 'ko-KR'
    const table = en ? ['Settings','Language','Audio','Music volume','Sound effects','Mute','Touch controls','Touch vibration','Graphics','Quality','Low','Medium','High','Reduce camera shake','Back to Home'] : ja ? ['設定','言語','オーディオ','音楽音量','効果音','ミュート','タッチ操作','振動','画質','品質','低','中','高','カメラ揺れを軽減','ホームへ戻る'] : ko ? ['설정','언어','오디오','음악 음량','효과음','음소거','터치 조작','진동','그래픽','품질','낮음','중간','높음','카메라 흔들림 줄이기','홈으로'] : ['设置','语言','音频','音乐音量','音效音量','静音','触控反馈','按键震动','画面','画质','低','中','高','减少镜头抖动','返回主页']
    const selectors = ['.screen-settings .modal-title','.language-label span','fieldset:first-of-type legend','.row label:nth-of-type(1) span','.row label:nth-of-type(2) span','.row:nth-of-type(3) span','fieldset:nth-of-type(2) legend','fieldset:nth-of-type(2) .row span','fieldset:nth-of-type(3) legend','fieldset:nth-of-type(3) .row span','.seg button:nth-child(1)','.seg button:nth-child(2)','.seg button:nth-child(3)','fieldset:nth-of-type(3) .row:last-child span','.screen-settings nav button']
    selectors.forEach((q,i) => { const el=this.root.querySelector<HTMLElement>(q); if(el) el.textContent=table[i] })
  }

  // ─── 事件 ────────────────────────────────────────────────────────────────

  private onClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (!target) return
    this.audio.unlock()
    this.audio.play('ui')
    const id = target.dataset.id ?? ''
    switch (target.dataset.action) {
      case 'go': this.actions.go(id as Screen); break
      case 'select-car': this.actions.selectCar(id); break
      case 'select-use': this.actions.useCar(id); this.audio.play('levelup'); this.toast('已设为出战战车', 'good'); break
      case 'unlock-car': this.actions.unlockCar(id); break
      case 'upgrade': this.actions.upgradeCar(id, target.dataset.stat as 'speed' | 'attack' | 'armor'); break
      case 'custom': {
        const value = target.dataset.value ?? ''
        if (!isVip(this.save.data)) {
          this.toast('VIP 专属改装，请先开通会员', 'bad')
          break
        }
        this.actions.customize(id, { [target.dataset.field!]: value } as Partial<Customization>)
        break
      }
      case 'vip-preset': {
        if (!isVip(this.save.data)) {
          this.toast('VIP 专属改装，请先开通会员', 'bad')
          break
        }
        const preset = VIP_PRESETS.find(item => item.id === target.dataset.preset)
        if (preset) {
          const { id: _presetId, name, ...customization } = preset
          this.actions.customize(id, customization)
          this.audio.play('levelup')
          this.toast(`已应用 VIP 套装：${name}`, 'good')
        }
        break
      }
      case 'claim-vip-daily': {
        this.actions.claimVipDaily()
        if (isVip(this.save.data) && this.save.data.vipDailyAt > 0 && todayKey(this.save.data.vipDailyAt) === todayKey()) {
          ;(target as HTMLButtonElement).disabled = true
          target.textContent = `已签到 +${MONTHLY.daily} 金币`
        }
        break
      }
      case 'toggle-ad-sound': {
        const video = target.closest('.vip-result-ad, .ad-modal')?.querySelector<HTMLVideoElement>('video')
        if (video) {
          video.muted = !video.muted
          target.textContent = video.muted ? '开启声音' : '静音'
          if (video.paused) void video.play().catch(() => undefined)
        }
        break
      }
      case 'play-reward-ad': this.playRewardAd(); break
      case 'dismiss-vip-ad': target.closest('.vip-result-ad')?.remove(); break
      case 'start-level': this.actions.startLevel(id); break
      case 'unlock-level': this.actions.unlockLevel(id); break
      case 'claim': this.actions.claimMission(id); break
      case 'buy-pack': {
        const pack = PACKS.find(p => p.id === id)
        if (pack) this.confirmPurchase(pack)
        break
      }
      case 'confirm-buy': if (this.pendingPack) this.actions.buyPack(this.pendingPack); this.hideModal(); break
      case 'buy-monthly': {
        this.actions.buyMonthly()
        const promo = target.closest<HTMLElement>('.vip-result-ad')
        if (promo && isVip(this.save.data)) {
          promo.classList.add('is-member')
          const title = promo.querySelector<HTMLElement>('.vip-result-copy b')
          const copy = promo.querySelector<HTMLElement>('.vip-result-copy p')
          if (title) title.textContent = 'VIP 已开通，今日签到奖励已到账'
          if (copy) copy.textContent = `会员每日签到可领取 ${MONTHLY.daily} 金币，并享受全部专属改装权益。`
          ;(target as HTMLButtonElement).textContent = '已开通 VIP'
          ;(target as HTMLButtonElement).disabled = true
        }
        break
      }
      case 'watch-ad': this.actions.watchAd(); break
      case 'claim-ad': this.actions.settings({ adAt: Date.now() }); this.audio.play('coin'); this.toast(`获得 ${this.adReward} 金币`, 'good'); this.hideModal(); this.actions.claimAdReward(); break
      case 'pause': this.actions.pause(true); break
      case 'create-room': this.actions.createRoom(); break
      case 'join-room': this.joinRoom(); break
      case 'start-online': this.actions.startOnline(); break
      case 'leave-room': this.actions.leaveRoom(); break
      case 'copy-invite': this.actions.copyInvite(); break
      case 'resume': this.hideModal(); this.actions.pause(false); break
      case 'restart': this.hideModal(); this.actions.restartBattle(); break
      case 'quit': this.hideModal(); this.actions.quitBattle(); break
      case 'again': this.hideModal(); this.actions.restartBattle(); break
      case 'close-modal': this.hideModal(); break
      case 'back': this.actions.go('title'); break
      case 'toast': this.toast('先通关上一关才能解锁', 'bad'); break
      case 'toggle': break
    }
  }

  private onPointerDown(e: PointerEvent): void {
    const target = (e.target as HTMLElement).closest<HTMLElement>('.toggle, .seg button')
    if (!target) return
    this.audio.unlock()
    if (target.matches('.toggle')) {
      const key = target.dataset.setting as 'muted' | 'reducedMotion' | 'touchVibration' | 'touchSfx'
      this.actions.settings({ [key]: !this.save.data[key] })
      this.refreshSettings()
      return
    }
    if (target.parentElement?.dataset.setting === 'quality') {
      this.actions.settings({ quality: target.dataset.value as SaveData['quality'] })
      this.refreshSettings()
    }
  }

  private onInput(e: Event): void {
    const el = e.target as HTMLInputElement
    if (el.matches('.room-input')) {
      el.value = sanitizeRoom(el.value)
      return
    }
    if (el.name === 'language') {
      this.actions.settings({ language: el.value as SaveData['language'] })
      document.documentElement.lang = el.value
      this.applySettingsLocale()
      this.applyLocale()
      return
    }
    if (el.type !== 'range') return
    this.fillRange(el)
    this.actions.settings({ [el.name]: Number(el.value) } as Partial<SaveData>)
  }

  private onChange(e: Event): void {
    const el = e.target as HTMLInputElement
    if (!el.matches('[data-custom-paint]')) return
    if (!isVip(this.save.data)) {
      this.toast('VIP 专属改装，请先开通会员', 'bad')
      return
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(el.value)) return
    this.actions.customize(el.dataset.id ?? '', { paint: el.value })
    this.audio.play('levelup')
    this.toast(this.translate('已应用自定义车漆'), 'good')
  }

  private fillRange(input: HTMLInputElement): void {
    const min = Number(input.min)
    const max = Number(input.max)
    input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`)
  }

  private bindRanges(): void {
    for (const input of this.root.querySelectorAll<HTMLInputElement>('input[type="range"]')) this.fillRange(input)
  }

  private joinRoom(): void {
    const field = this.root.querySelector<HTMLInputElement>('.online-body .room-input')
    if (!field) return
    const code = sanitizeRoom(field.value)
    if (code.length < 4) {
      this.toast('请输入 4–8 位房间号码', 'bad')
      return
    }
    this.actions.joinRoom(code)
  }

  private onKey(e: KeyboardEvent): void {
    if (this.screen === 'hud') return
    if ((e.target as HTMLElement).matches?.('input')) return
    if (e.code === 'Escape' && this.screen !== 'title') {
      e.preventDefault()
      this.actions.go('title')
    }
  }

  private set(slot: string, text: string): void {
    if (this.hudCache.get(slot) === text) return
    this.hudCache.set(slot, text)
    const el = this.root.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
    if (el) el.textContent = text
  }

  // ─── 模板 ────────────────────────────────────────────────────────────────

  private template(): string {
    return /* html */ `
<section class="screen screen-boot is-active" data-screen="boot">
  <div class="boot-logo">战车割草大作战</div>
  <div class="boot-bar"><i></i></div>
  <div class="boot-label">正在启动车库系统…</div>
</section>

<div class="topbar" data-topbar>
  <div class="brand"><span class="brand-mark">◆</span><b>战车割草</b><small>NEON GARAGE</small></div>
  <div class="top-actions">
    <button class="coin-chip" data-action="go" data-id="shop" aria-label="金币商店">${ICON.coin}<b data-coins>0</b><i>+</i></button>
    <button class="icon-btn" data-action="go" data-id="settings" aria-label="设置">${ICON.gear}</button>
  </div>
</div>

<section class="screen screen-title" data-screen="title">
  <div class="title-hero">
    <span class="kicker"><i></i>未来战车 · 怪潮生存</span>
    <h1 class="hero-title"><span>战车割草</span><span>大作战</span></h1>
    <p class="hero-sub">驾驶 · 收割 · 生存</p>
    <p class="hero-copy">驾驭你的未来战车，在夕阳下的赛道迎战怪潮。解锁十四款战车、改装专属武器，单人开战或与好友并肩清场。</p>
  </div>
  <div class="title-side">
    <nav class="home-menu" aria-label="主菜单">
      <button class="home-action home-action-primary" data-action="go" data-id="levels"><i class="home-action-icon">▶</i><span><b>开始游戏</b><small>单人闯关 · 割草猎潮</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="garage"><i class="home-action-icon">◆</i><span><b>战车选择</b><small>${CARS.length} 款战车 · 改装升级</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="online"><i class="home-action-icon">⌁</i><span><b>联机合作</b><small>2–4 人组队狩猎</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="missions"><i class="home-action-icon">✦</i><span><b>任务与奖励</b><small>完成挑战领取金币</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="leaderboard"><i class="home-action-icon">🏆</i><span><b>排行榜</b><small>本地战绩 · 击杀榜</small></span><em>›</em></button>
      <button class="home-action" data-action="go" data-id="bestiary"><i class="home-action-icon">☠</i><span><b>怪物图鉴</b><small>认识猎场中的敌人</small></span><em>›</em></button>
    </nav>
    <div class="home-shortcuts"><button data-action="go" data-id="shop">金币商店 <span>↗</span></button><button data-action="go" data-id="settings">游戏设置 <span>⚙</span></button></div>
    <div class="side-stat"><small>累计击杀</small><b>${this.save.data.stats.kills}</b></div>
    <div class="side-stat"><small>车库收藏</small><b>${this.save.data.owned.length}<em>/${CARS.length}</em></b></div>
    <div class="side-stat"><small>最高连杀</small><b>×${this.save.data.stats.bestCombo}</b></div>
  </div>
  <footer class="title-foot"><span>WASD 驾驶 · 鼠标/空格开火 · Shift 冲刺 · E 技能</span><span class="vip-pill" data-vip>VIP 未开通</span></footer>
</section>

<section class="screen screen-bestiary" data-screen="leaderboard"><div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">HALL OF FAME</span><h2>本地排行榜</h2></div><div class="head-car">本机战绩</div></div><div class="record-list mission-list"></div></section>

<section class="screen screen-bestiary" data-screen="bestiary">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title" aria-label="返回主页">${ICON.back}</button><div><span class="kicker">猎场资料库</span><h2>怪物图鉴</h2></div><div class="head-car">敌方档案 · ${Object.keys(MONSTERS).length} 种</div></div>
  <div class="bestiary-grid"></div>
  <nav class="bestiary-actions"><button class="btn" data-action="go" data-id="title">返回主页</button><button class="btn btn-primary" data-action="go" data-id="levels">前往关卡</button></nav>
</section>

<section class="screen screen-garage" data-screen="garage">
  <div class="garage-layout">
    <aside class="garage-side"><div class="side-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><h2>战车车库</h2></div><div class="car-list"></div></aside>
    <div class="garage-stage">
      <div class="preview-tip">拖动旋转 · 滚轮/双指缩放</div>
      <div class="preview-controls"><button type="button" class="preview-control" data-preview-action="zoom-out" aria-label="缩小预览">−</button><button type="button" class="preview-control" data-preview-action="zoom-in" aria-label="放大预览">＋</button><button type="button" class="preview-control preview-spin" data-preview-action="spin" aria-label="自动旋转" aria-pressed="true">↻</button></div>
    </div>
    <aside class="car-panel"></aside>
  </div>
</section>

<section class="screen screen-levels" data-screen="levels">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">闯关模式</span><h2>猎场地图</h2></div><div class="head-car">出战：<b>${carById(this.save.data.selected).name}</b></div></div>
  <div class="level-grid"></div>
  <p class="page-foot">每关都有递进的怪物波次与 Boss。通关解锁下一张地图，首次通关奖励大量金币。</p>
</section>

<section class="screen screen-missions" data-screen="missions">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">每日任务</span><h2>狩猎委托</h2></div><div class="head-car">今日进度</div></div>
  <div class="mission-list"></div>
</section>

<section class="screen screen-shop" data-screen="shop">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">金币商店</span><h2>补给与礼包</h2></div><div class="head-car">余额 <b data-coins>0</b></div></div>
  <div class="shop-layout"><div class="shop-grid"></div><div class="shop-side"></div></div>
</section>

<section class="screen screen-online" data-screen="online">
  <div class="page-head"><button class="icon-btn" data-action="go" data-id="title">${ICON.back}</button><div><span class="kicker">联机合作</span><h2>组队狩猎</h2></div><div class="head-car">2–4 人</div></div>
  <div class="online-body"></div>
</section>

<section class="screen screen-hud" data-screen="hud">
  <div class="hud">
    <div class="hud-topleft">
      <div class="hud-car"><b data-slot="car">铁砧</b><small>战车状态</small></div>
      <div class="hp-wrap"><div class="hp-bar"><i class="hp-fill"></i></div><span data-slot="hp-text">120 / 120</span><em class="hud-shield">护盾</em></div>
    </div>
    <div class="hud-topcenter">
      <div class="wave-chip"><span class="live-dot"></span><b data-slot="wave">第 1 / 4 波</b></div>
      <div class="boss-bar"><div class="boss-name" data-slot="boss-name">灭世机兵 · 泰坦</div><div class="boss-track"><i class="boss-fill"></i></div></div>
      <div class="combo"></div>
    </div>
    <div class="hud-topright">
      <div class="hud-coins">${ICON.coin}<b data-slot="coin-hud">0</b></div>
      <div class="hud-kills"><small>击杀</small><b data-slot="kills">0</b></div>
      <button class="icon-btn" data-action="pause" aria-label="暂停">${ICON.gear}</button>
    </div>
    <div class="hud-online">
      <div class="online-panel"><h4>队伍生命值</h4><div class="player-list"></div></div>
      <div class="online-panel"><h4>击杀排行榜</h4><div class="leader-list"></div></div>
    </div>
    <div class="crosshair"></div>
    <div class="hud-hint">WASD 驾驶 · 鼠标瞄准 · 左键/空格 开火 · Shift 冲刺 · E 技能</div>
    <div class="touch-ui">
      <div class="stick-zone"><span class="stick-ring"></span><span class="stick-knob"></span></div>
      <div class="touch-actions">
        <button class="touch-btn fire" data-touch="jump" aria-label="开火"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.3"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg><span class="touch-label">开火</span><small class="touch-sub">持续连射</small></button>
        <button class="touch-btn dash" data-touch="sprint" aria-label="冲刺"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m13.5 2-9 11h7l-1 9 9-12h-7z"/></svg><span class="touch-label">冲刺</span><small class="touch-sub">短时加速</small></button>
        <button class="touch-btn skill" data-touch="interact" aria-label="技能"><svg class="touch-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg><span class="touch-label" data-slot="skill-name">技能</span><small class="touch-sub">主动技能</small></button>
      </div>
    </div>
  </div>
</section>

<section class="screen screen-settings" data-screen="settings">
  <div class="modal">
    <h2 class="modal-title">设置</h2>
    <div class="settings-grid">
      <fieldset><legend>音频</legend>
        <label class="row language-label"><span>语言</span><select name="language"><option value="zh-CN">简体中文</option><option value="en-US">English</option><option value="ja-JP">日本語</option><option value="ko-KR">한국어</option></select></label>
        <label class="row"><span>音乐音量</span><input type="range" name="musicVolume" min="0" max="1" step="0.05"></label>
        <label class="row"><span>音效音量</span><input type="range" name="sfxVolume" min="0" max="1" step="0.05"></label>
        <div class="row"><span>静音</span><button class="toggle" data-setting="muted" aria-pressed="false"><i></i></button></div>
        <div class="row"><span>触控键音效</span><button class="toggle" data-setting="touchSfx" aria-pressed="true"><i></i></button></div>
      </fieldset>
      <fieldset><legend>触控反馈</legend>
        <div class="row"><span>按键震动</span><button class="toggle" data-setting="touchVibration" aria-pressed="true"><i></i></button></div>
        <p class="setting-note">震动需设备和浏览器支持；iPad 若不支持会自动静默忽略。</p>
      </fieldset>
      <fieldset><legend>画面</legend>
        <div class="row"><span>画质</span><div class="seg" data-setting="quality"><button data-value="low">低</button><button data-value="medium">中</button><button data-value="high">高</button></div></div>
        <div class="row"><span>减少镜头抖动</span><button class="toggle" data-setting="reducedMotion" aria-pressed="false"><i></i></button></div>
      </fieldset>
    </div>
    <p class="modal-note">存档会自动保存在本机浏览器中，包含金币、战车、升级、改装与会员状态。</p>
    <nav class="menu menu-row"><button class="btn" data-action="go" data-id="title">返回主页</button></nav>
  </div>
</section>

<div class="modal-layer"></div>
<div class="toast"></div>`
  }
}

const SEAT_COLORS: Record<Seat, string> = { p1: '#4dffd2', p2: '#ffd35c', p3: '#ff5cf0', p4: '#7ef9ff' }
