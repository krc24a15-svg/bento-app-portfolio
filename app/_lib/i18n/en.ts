
export const EN: Record<string, string> = {
  // ---- 曜日（app/_lib/dateLabel.ts が (木) → (Thu) に差し替える）----
  '日': 'Sun',
  '月': 'Mon',
  '火': 'Tue',
  '水': 'Wed',
  '木': 'Thu',
  '金': 'Fri',
  '土': 'Sat',

  // ---- 短い札・ボタン ----
  '現在': 'Now',
  '変更': 'Change',
  'まで': '',
  '氏名': 'Name',
  '必須': 'Required',
  '学科': 'Department',
  '学年': 'Year',
  'もどる': 'Back',
  'ゲスト': 'Guest',
  '閉じる': 'Close',
  '受取日': 'Pick-up date',
  '受け取り': 'Pick up',
  '受付は': 'Order by',
  'やめる': 'Cancel',
  '未受取': 'Not picked up',
  'あとで': 'Later',
  'えらぶ': 'Choose',
  'クラス': 'Class',
  'ごよやく': 'YOUR ORDERS',
  'お品もの': 'Lunch',
  '照会する': 'Look up',
  '受取済み': 'Picked up',
  '受付終了': 'Closed',
  '送信する': 'Send',
  'おまかせ': "Chef's choice",
  'もう一回': 'Try again',
  'おなまえ': 'YOUR NAME',
  '電話番号': 'Phone number',
  '学科が先': 'Choose a department first',
  '学年が先': 'Choose a year first',
  '予約の変更': 'Change your order',
  '現在選択中': 'Currently chosen',
  'お品書きへ': 'Back to the menu',
  'キャンセル': 'Cancel',
  '自分で選ぶ': 'Choose it myself',
  '注文を始める': 'Start ordering',
  '使い方をみる': 'How to use this app',
  'じぶんの予約': 'My orders',
  '予約一覧': 'My orders',
  'この日はこれ': 'This one for the day',
  '学科をえらぶ': 'Choose a department',
  '山田 太郎': 'Taro Yamada',
  '設定中...': 'Setting up...',
  '変更内容を保存': 'Save changes',
  'ホームへもどる': 'Back to home',
  'カートに入れる': 'Add to cart',
  'えらんでいます': 'Choosing...',
  'これで確定する': 'Go with this one',
  'おまかせで決める': "Let the chef choose",
  '確認画面へすすむ': 'Go to confirmation',
  '通知をオンにする': 'Turn on notifications',
  'さいしゅうかくにん': 'FINAL CHECK',
  'この内容で予約する': 'Place this order',
  'キャンセルしました': 'Cancelled',
  'ごよやくのとりけし': 'CANCEL YOUR ORDER',
  'かいぜんアンケート': 'QUICK SURVEY',
  '送っています...': 'Sending...',
  '前の日はありません': 'No earlier day',
  '次の日はありません': 'No later day',
  'ブラウザで開き直す': 'Open in your browser',
  '右上の「…」を押す': 'Tap the "…" at the top right',
  '電話番号を登録する': 'Register your phone number',
  '保存しています...': 'Saving...',
  'ただいま処理中...': 'Working on it...',
  'うけつけしゅうりょう': 'ORDERS CLOSED',
  'はい、キャンセルする': 'Yes, cancel it',
  'このお知らせを閉じる': 'Close this notice',
  'まだ予約がありません': 'You have no orders yet',
  'ホーム画面に追加する': 'Add to home screen',
  '号館をえらんでください': 'Choose a building',
  '違う電話番号で調べ直す': 'Search with another phone number',
  'すべて入力してください': 'Please fill in every field',
  '変更の受付を終了しました': 'Changes are closed',
  'お弁当をえらんでください': 'Please choose a lunch',
  'この端末では変更できません': 'You cannot change it on this device',
  '予約が見つかりませんでした': 'Your order was not found',
  'えらんだお弁当がありません': 'You have not chosen a lunch',
  'キャンセルしています...': 'Cancelling...',
  '「ホーム画面に追加」を選ぶ': 'Tap "Add to Home Screen"',
  '予約を読み込んでいます...': 'Loading your order...',
  'いま予約できる日がありません': 'There is no day you can order for',
  'ご協力 ありがとうございます': 'THANK YOU',
  'どこが不満でしたか？（任意）': 'What could be better? (optional)',
  'どれにするか決められない人へ': 'For when you cannot decide',
  '追加されたアイコンから開き直す': 'Open it again from the new icon',
  '下のボタンからお弁当をえらべます': 'Use the button below to choose a lunch',
  'お品書きを読み込んでいます...': 'Loading the menu...',
  'ただいま予約を受け付けておりません': 'Orders are not open right now',
  '画面下の「共有」ボタン（□に↑）を押す':
    'Tap the share button at the bottom (a square with an arrow)',
  'この日のメニューはまだ登録されていません': 'No menu has been set for this day yet',
  '「ブラウザで開く」（Safariで開く）を選ぶ': 'Choose "Open in browser" (Open in Safari)',

  // ---- 差し込みのあるもの ----
  '{c}組': 'Class {c}',
  '{at} まで': 'until {at}',
  '{name} 様': '{name}',
  '{date} 配信': 'Sent {date}',
  '{date} を見る': 'See {date}',
  'お知らせ{n}件を閉じる': 'Close {n} notices',
  '{name}（現在選択中）': '{name} (currently chosen)',
  '{date} のメニューはまだ登録されていません': 'No menu has been set for {date} yet',

  // ---- 文 ----
  'これは': 'This is a ',
  'です。下のボタンを押すと、前の予約は取り消されます。':
    '. When you tap the button below, your previous order is cancelled.',
  'やめる場合は、そのまま予約の確認画面に戻れば前の予約が残ります。':
    'If you change your mind, just go back to your orders and the previous one stays.',
  'この内容で予約します。よければ下のボタンを押してください。':
    'This is your order. If it looks right, tap the button below.',
  '受け取る号館をえらんでください。': 'Choose the building where you will pick it up.',
  '予約をした端末で開いてください。': 'Please open it on the device you ordered from.',
  '締切前なら、下のボタンから予約し直せます。':
    'Before the deadline, you can order again with the button below.',
  'いまのお弁当予約の満足度を教えてください。': 'How happy are you with the lunch ordering?',
  'この予約をキャンセルします。よろしいですか？': 'Cancel this order. Are you sure?',
  'この端末には予約の情報が保存されていません。': 'No order is saved on this device.',
  '登録した電話番号を入力すると、予約を確認できます。':
    'Enter the phone number you registered to see your orders.',
  '受付が再開しましたら、あらためてお知らせします。': 'We will let you know when orders open again.',
  'ホーム画面に追加すると、アプリのように開けます。':
    'Add it to your home screen and it opens like an app.',
  '受付を終了したため、変更・キャンセルはできません。':
    'Orders are closed, so you cannot change or cancel it.',
  '改善アンケートにご協力お願いします。': 'Please help us with a short survey.',
  'いただいたご意見は、これからの改善に使わせていただきます。':
    'We will use your answer to make this better.',
  '例：受け取りに時間がかかる、えらべるお弁当を増やしてほしい':
    'e.g. pick-up takes too long, I want more choices',
  '受取時の確認と、取りに来られていないときの連絡に使います。':
    'We use this to check your order and to contact you if you do not come.',
  'この操作をしないと、iPhoneでは通知を受け取れません。':
    'Without this, iPhone cannot receive notifications.',
  'ご都合が悪くなった場合は、受取カウンターへお申し出ください。':
    'If you can no longer come, please tell the staff at the pick-up desk.',
  '新しい予約は完了しましたが、前の予約を取り消せませんでした。':
    'Your new order was placed, but the previous one could not be cancelled.',
  '予約の確認画面から、いらないほうをキャンセルしてください。':
    'Please cancel the one you do not need from your orders.',
  '注文者情報が見つかりません。登録画面に戻って入力してください。':
    'Your details were not found. Please go back and register.',
  '入力された内容は、弁当の受取確認と緊急の連絡にのみ使用します。':
    'We only use this to hand you your lunch and to contact you in an emergency.',
  '電話番号は、予約を確認・変更するときの照合に使います。':
    'Your phone number is used to look up and change your orders.',
  '近い受取日はすべて休業日のため、いまご案内できる日がありません。':
    'The next pick-up days are all closed, so there is no day to show.',
  'iPhoneで通知を受け取るには、ホーム画面に追加してください。':
    'To get notifications on iPhone, add this to your home screen.',
  'お弁当の受け取り忘れを防ぐため、通知をオンにしておくことをおすすめします。':
    'We recommend turning on notifications so you do not forget to pick up your lunch.',
  'キャンセル済み、または受け取り済みの可能性があります。予約の確認画面で確かめてください。':
    'It may already be cancelled or picked up. Please check your orders.',
  '受付は {at} まででした。ご都合が悪くなった場合は、受取カウンターへお申し出ください。':
    'Orders closed at {at}. If you can no longer come, please tell the staff at the pick-up desk.',
  '通知がブロックされています。ブラウザの設定でこのサイトの通知を「許可」に変更してください。':
    'Notifications are blocked. Please allow notifications for this site in your browser settings.',
  '通知を受け取るには、電話番号を登録してください。お弁当の予約より先に、通知だけ登録できます。':
    'Register your phone number to get notifications. You can do this before ordering.',
  'いまLINEなどのアプリの中で開いています。この状態では通知を受け取れず、予約の情報も別々に保存されます。':
    'You are viewing this inside another app such as LINE. Here you cannot get notifications, and your orders are saved separately.',

  // ---- エラー ----
  '変更に失敗しました。': 'The change could not be saved.',
  '送信に失敗しました。': 'It could not be sent.',
  '注文処理に失敗しました。': 'Your order could not be placed.',
  'キャンセルに失敗しました。': 'It could not be cancelled.',
  '予約をキャンセルしました。': 'Your order was cancelled.',
  '通知の有効化に失敗しました。': 'Notifications could not be turned on.',
  '予約情報の取得に失敗しました。': 'Your orders could not be loaded.',
  '予約を読み込めませんでした。電波の良いところで、もう一度開いてください。':
    'Your orders could not be loaded. Please open this page again where the signal is better.',
  'いま予約を確認できません。10分ほどたってから開き直してください。':
    'Your orders cannot be checked right now. Please open this page again in about 10 minutes.',
  '下の表示は、前に読み込んだときのものです。': 'The list below is from the last time it loaded.',
  '通知設定の保存に失敗しました。': 'Your notification settings could not be saved.',
  '前の予約の取り消しに失敗しました。': 'The previous order could not be cancelled.',
  '予約が完了しました。': 'Your order is complete.',
  '予約を変更しました。': 'Your order was changed.',
  'キャンセルの処理に失敗しました。': 'The cancellation did not go through.',
  '通知の設定が未完了です（NEXT_PUBLIC_VAPID_PUBLIC_KEY が未設定）。':
    'Notifications are not set up yet (NEXT_PUBLIC_VAPID_PUBLIC_KEY is missing).',

  // ---- アンケートの評価 ----
  'わるい': 'Poor',
  'ふつう': 'OK',
  'よい': 'Good',
  // ---- 号館（表示だけ併記。保存される値は '2号館' のまま）----
  '2号館': '2号館 (Building 2)',
  '5号館': '5号館 (Building 5)',
  '6号館': '6号館 (Building 6)',
};
