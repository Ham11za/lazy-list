// ---- Lazy List ----
// State lives in ONE place: the `tasks` array (plus `farm` for the game).
// Every change updates the data, saves it, then calls render() / renderFarm().
// render() rebuilds the list from the array, so the screen always matches the data.

// ---- Languages ----
// Every visible text lives in this dictionary. English is the fallback and the
// app ships with Arabic, French and Portuguese (Brazil). `t("key")` returns the
// text for the active language.

const TRANSLATIONS = {
  en: {
    "app.title": "Lazy List — To-Do",
    "app.subtitle": "Get it out of your head.",
    "topbar.skyTitle": "Auto follows your real local time: day 6:00–18:00, night after that",
    "topbar.appearance": "Appearance",
    "lang.label": "Language",
    "theme.auto": "Auto",
    "theme.day": "☀️ Day",
    "theme.night": "🌙 Night",
    "tasks.newLabel": "New task",
    "tasks.placeholder": "What needs doing?",
    "tasks.dueLabel": "Due date",
    "tasks.dueTitle": "Pick a date for this upcoming task",
    "tasks.add": "Add",
    "tasks.placeholderUpcoming": "What's coming up?",
    "tasks.placeholderDelayed": "Add a task for today…",
    "tasks.dateRequired": "Pick a date for this upcoming task.",
    "tasks.dateFuture": "Upcoming tasks need a date after today.",
    "topics.label": "Task sections",
    "topic.today": "Today",
    "topic.upcoming": "Upcoming",
    "topic.delayed": "Delayed",
    "todayTabs.label": "Today tasks",
    "today.active": "Active",
    "today.done": "Done",
    "tasks.clear": "Clear completed",
    "task.edit": "edit",
    "empty.initial": "Nothing here yet — add your first task above.",
    "empty.active": "No active tasks for today. Nice work!",
    "empty.done": "Nothing completed yet.",
    "empty.upcoming": "No upcoming tasks yet — add one with a date above.",
    "empty.delayed": "Nothing delayed — you're all caught up!",
    "count.done": "{done} of {total} done",
    "farm.defaultName": "My Farm",
    "farm.hint": "Finish a focus timer to grow real plants: 10–19 min → apple, 20–39 min → banana, 40+ min → orange. 10 sessions = harvest!",
    "farm.harvestCount": "Fruits: {n}",
    "farm.boardTitle": "Plant development",
    "farm.next": "Focus {minutes} min → {plant}",
    "farm.nextNone": "Focus {minutes} min → no plant (needs 10+ min)",
    "farm.basket": "Fruits kept on your farm",
    "farm.basketItem": "{fruit}: {n}",
    "plant.apple": "Apple plant",
    "plant.banana": "Banana plant",
    "plant.orange": "Orange plant",
    "plant.short.apple": "Apple",
    "plant.short.banana": "Banana",
    "plant.short.orange": "Orange",
    "plant.rule.apple": "Focus 10–19 min",
    "plant.rule.banana": "Focus 20–39 min",
    "plant.rule.orange": "Focus 40+ min",
    "plant.empty": "Empty plot",
    "plant.level1": "Level 1 · Sprout",
    "plant.level2": "Level 2 · Growing",
    "plant.level3": "Level 3 · Almost ripe",
    "plant.reward": "At 10/10 → {fruit}",
    "plant.harvested": "Harvested · in your basket",
    "plant.progress": "{plant} growth",
    "fruit.apple": "apple",
    "fruit.banana": "banana",
    "fruit.orange": "orange",
    "timer.title": "Study Timer",
    "timer.modesLabel": "Timer mode",
    "timer.focus": "Focus",
    "timer.break": "Break",
    "timer.focusBtn": "Focus {n}",
    "timer.breakBtn": "Break {n}",
    "timer.start": "Start",
    "timer.pause": "Pause",
    "timer.reset": "Reset",
    "timer.durationLabel": "Timer length in minutes",
    "timer.focusMinutesAria": "Focus minutes",
    "timer.breakMinutesAria": "Break minutes",
    "timer.minutes": "min",
    "timer.focusDoneTitle": "Focus session complete!",
    "timer.breakStarted": "Break time started automatically — {minutes} min. Stretch and relax.",
    "timer.breakDoneTitle": "Break is over!",
    "timer.cycleDone": "Timer stopped — press Start for a new cycle.",
    "timer.noticeDismiss": "Dismiss notification",
    "timer.farmGrow": "{plant} +1 — now {n}/10",
    "timer.farmHarvest": "🎉 Harvested! Your {fruit} is saved on the farm.",
    "timer.farmTooShort": "Under 10 min — no plant grew. Try 10 min or more!",
    "streak.title": "Focus streak",
    "streak.locked": "Locked",
    "streak.lockedHint": "Focus 1 hour in total to turn on your streak · {done}/{goal} min",
    "streak.day": "1 day",
    "streak.days": "{n} days",
    "streak.keepToday": "You focused today — keep the flame alive tomorrow!",
    "streak.keepTomorrow": "Focus today to keep your streak alive.",
    "streak.broken": "Streak broken — finish a focus session today to start again.",
    "streak.bestOne": "Best streak: 1 day",
    "streak.best": "Best streak: {n} days",
    "streak.aria": "Focus streak progress",
    "water.title": "Farm pond",
    "water.lockedHint": "Complete your streak to unlock the water · {done}/{goal} min",
    "water.readyHint": "Water your plants",
    "water.wateredToday": "Plants watered today — come back tomorrow",
    "songs.title": "Calm Sounds",
    "songs.toggleOn": "🔊 Sound on",
    "songs.toggleOff": "🔇 Sound off",
    "songs.hint": "Tap a sound to study with.",
    "songs.playing": "Now playing: {name}",
    "songs.credits": "Real recordings · Sound credits",
    "sound.rain": "Rain",
    "sound.ocean": "Ocean",
    "sound.fire": "Flaming Woods",
    "sound.8hz": "8 Hz",
    "sound.8hzHint": "8 Hz binaural theta wave — best with headphones",
    "sound.night": "Night",
    "onboarding.label": "Farm setup",
    "onboarding.step1": "Step 1 of 3",
    "onboarding.step2": "Step 2 of 3",
    "onboarding.step3": "Step 3 of 3",
    "step1.title": "Name your farm",
    "step1.copy": "Welcome to Lazy List! Finish focus timers to grow your farm. What should we call it?",
    "farmName.placeholder": "e.g. Cedar Grove",
    "farmName.aria": "Farm name",
    "general.continue": "Continue",
    "step2.title": "Pick a calm sound",
    "step2.copy": "Pick a real sound to study with. You can change it anytime.",
    "step3.copy": "Finish a focus timer to grow your garden. The focus length decides which plant grows:",
    "step3.grow": "Each finished focus session of 10+ min grows that plant +1. Fill it to 10/10 and it turns into fruit that stays on your farm!",
    "step3.extra": "On the right there is a big study timer with your own minutes, five real sounds, and an Auto day/night theme.",
    "intro.done": "Visit my farm",
    "meta.overdue": "Overdue · {date}",
    "meta.dueToday": "Due today",
    "meta.due": "Due {date}",
    "sky.autoDay": "Auto · Day",
    "sky.autoNight": "Auto · Night",
    "sky.dayMode": "Day mode",
    "sky.nightMode": "Night mode",
    "a11y.markDone": "Mark task as done",
    "a11y.deleteTask": "Delete task",
    "a11y.editTask": "Edit task",
    "character.pick": "Choose your character",
    "character.male": "Milo",
    "character.female": "Perla",
    "character.maleTag": "Boy",
    "character.femaleTag": "Girl",
    "character.idle": "Ready when you are!",
    "character.focus": "You've got this!",
    "character.rest": "Enjoy your break!",
    "menu.title": "Menu",
    "menu.open": "Open menu",
    "menu.close": "Close menu",
    "menu.timerTitle": "Study timer lengths",
    "menu.dataTitle": "Your data",
    "menu.resetHint": "Erase your tasks, farm, settings, and sign you out on this device.",
    "menu.reset": "Reset everything",
    "menu.resetConfirm": "Tap again to erase everything",
    "leaderboard.title": "Leaderboard",
    "leaderboard.week": "This week",
    "leaderboard.all": "All time",
    "leaderboard.accountNote": "Your username is the name shown on the board.",
    "leaderboard.timeNote": "The daily limit and weekly board reset at 00:00 UTC. Your farm streak follows the app's verified clock; the leaderboard streak uses UTC.",
    "leaderboard.loading": "Loading…",
    "leaderboard.error": "Couldn't load the leaderboard. Check your connection and try again.",
    "leaderboard.errorServer": "The server had a problem loading the leaderboard. Try again in a moment.",
    "leaderboard.retry": "Try again",
    "leaderboard.empty": "No one is on the board yet. Be the first!",
    "leaderboard.anonymous": "Anonymous",
    "leaderboard.yourRank": "Your rank: #{rank} · {minutes} min",
    "leaderboard.unranked": "Finish a focus session to join the board.",
    "leaderboard.minShort": "min",
    "leaderboard.streakTitle": "Day streak",
    "account.title": "Account",
    "account.signedInAs": "Signed in as {name}",
    "account.logout": "Log out",
    "account.logoutOthers": "Log out of other devices",
    "account.logoutOthersBusy": "Signing out…",
    "account.logoutOthersDone": "Other devices have been signed out.",
    "account.changePassword": "Change password",
    "account.changePasswordHint": "Changing your password signs you out on other devices.",
    "account.currentPassword": "Current password",
    "account.currentPasswordPlaceholder": "Your current password",
    "account.newPassword": "New password",
    "account.confirmNewPassword": "Confirm new password",
    "account.changePasswordBtn": "Update password",
    "account.changePasswordBusy": "Updating…",
    "account.changePasswordDone": "Password changed. Other devices have been signed out.",
    "account.wrongPassword": "That password is incorrect.",
    "account.samePassword": "Choose a new password that's different from your current one.",
    "account.passwordRequired": "Enter your password.",
    "account.passwordPlaceholder": "Enter your password",
    "account.deleteAccount": "Delete account",
    "account.deleteHint": "This permanently deletes your account and focus history on the server. Tasks and farm on this device stay.",
    "account.deleteAccountBtn": "Delete my account",
    "account.deleteAccountBusy": "Deleting…",
    "account.deleted": "Your account was deleted.",
    "auth.tabsLabel": "Account",
    "auth.signupTab": "Create account",
    "auth.loginTab": "Log in",
    "auth.signupTitle": "Create your account",
    "auth.loginTitle": "Welcome back",
    "auth.signupCopy": "Create a free account with a username and password. No email needed.",
    "auth.loginCopy": "Log in with your username and password to keep going.",
    "auth.usernameLabel": "Username",
    "auth.usernamePlaceholder": "e.g. Perla",
    "auth.usernameHint": "2–16 characters. This is the name shown on the leaderboard.",
    "auth.passwordLabel": "Password",
    "auth.passwordPlaceholder": "At least 6 characters",
    "auth.confirmPasswordLabel": "Confirm password",
    "auth.confirmPasswordPlaceholder": "Type it again",
    "auth.showPassword": "Show",
    "auth.hidePassword": "Hide",
    "auth.passwordMismatch": "The two passwords don't match.",
    "auth.signupBtn": "Create account",
    "auth.loginBtn": "Log in",
    "auth.signingUp": "Creating account…",
    "auth.loggingIn": "Logging in…",
    "auth.usernameInvalid": "Use 2–16 letters or numbers, without links.",
    "auth.usernameBanned": "That name contains a word that isn't allowed. Try another one.",
    "auth.passwordTooShort": "Password must be at least 6 characters.",
    "auth.usernameTaken": "That username is already taken. Try another one.",
    "auth.badCredentials": "Wrong username or password.",
    "auth.sessionExpired": "Your session ended. Please log in again.",
    "auth.offline": "Couldn't reach the server. Check your connection and try again.",
    "auth.serverError": "The server had a problem. Please try again in a moment.",
    "auth.rateLimited": "Too many attempts. Please wait a few minutes and try again.",
    "auth.dataNote": "Your tasks and farm on this device stay as they are.",
    "offline.message": "You're offline — Lazy List still works. Focus sessions will sync when you're back online.",
    "menu.introTitle": "Intro video",
    "intro.replayHint": "Watch the intro video again anytime.",
    "intro.replay": "Watch intro video",
    "intro.kicker": "Welcome",
    "intro.title": "A quick look at Lazy List",
    "intro.copy": "Watch this short video to the end to unlock your farm and study timer.",
    "intro.videoLabel": "Lazy List intro video",
    "intro.fallback": "Your browser cannot play this video.",
    "intro.statusRequired": "Watch the video to the end to continue.",
    "intro.statusWatched": "Video finished — you can continue.",
    "intro.statusReplay": "You already watched this video — close it anytime.",
    "intro.loading": "Loading video…",
    "intro.error": "The video could not be loaded. Check your connection and try again.",
    "intro.retry": "Try again",
    "intro.continue": "Continue",
    "intro.back": "Back to app",
    "intro.hint": "You only need to watch it once. You can replay it anytime from the menu.",
  },
  ar: {
    "app.title": "Lazy List — المهام",
    "app.subtitle": "أفرِغ ما في رأسك.",
    "topbar.skyTitle": "تلقائي يتبع وقت جهازك الحقيقي: النهار من 6:00 إلى 18:00، ثم يبدأ الليل",
    "topbar.appearance": "المظهر",
    "lang.label": "اللغة",
    "theme.auto": "تلقائي",
    "theme.day": "☀️ نهاري",
    "theme.night": "🌙 ليلي",
    "tasks.newLabel": "مهمة جديدة",
    "tasks.placeholder": "ما الذي تريد إنجازه؟",
    "tasks.dueLabel": "تاريخ الاستحقاق",
    "tasks.dueTitle": "اختر تاريخًا لهذه المهمة القادمة",
    "tasks.add": "إضافة",
    "tasks.placeholderUpcoming": "ما القادم؟",
    "tasks.placeholderDelayed": "أضف مهمة لليوم…",
    "tasks.dateRequired": "اختر تاريخًا لهذه المهمة القادمة.",
    "tasks.dateFuture": "المهام القادمة تحتاج تاريخًا بعد اليوم.",
    "topics.label": "أقسام المهام",
    "topic.today": "اليوم",
    "topic.upcoming": "قادمة",
    "topic.delayed": "متأخرة",
    "todayTabs.label": "مهام اليوم",
    "today.active": "النشطة",
    "today.done": "المنجزة",
    "tasks.clear": "حذف المنجزة",
    "task.edit": "تعديل",
    "empty.initial": "لا توجد مهام بعد — أضف أول مهمة بالأعلى.",
    "empty.active": "لا توجد مهام نشطة لليوم. عمل رائع!",
    "empty.done": "لم تنجز أي مهمة بعد.",
    "empty.upcoming": "لا توجد مهام قادمة بعد — أضف مهمة بتاريخ أعلاه.",
    "empty.delayed": "لا توجد مهام متأخرة — أنجزت كل شيء!",
    "count.done": "{done} من {total} منجزة",
    "farm.defaultName": "مزرعتي",
    "farm.hint": "أنهِ مؤقّت تركيز لتنمو نباتات حقيقية: 10–19 دقيقة → تفاح، 20–39 دقيقة → موز، 40 دقيقة أو أكثر → برتقال. 10 مرات = حصاد!",
    "farm.harvestCount": "الفواكه: {n}",
    "farm.boardTitle": "تطوّر النباتات",
    "farm.next": "تركيز {minutes} دقيقة → {plant}",
    "farm.nextNone": "تركيز {minutes} دقيقة → بدون نبتة (تحتاج 10 دقائق أو أكثر)",
    "farm.basket": "الفواكه المحفوظة في مزرعتك",
    "farm.basketItem": "{fruit}: {n}",
    "plant.apple": "نبتة تفاح",
    "plant.banana": "نبتة موز",
    "plant.orange": "نبتة برتقال",
    "plant.short.apple": "تفاح",
    "plant.short.banana": "موز",
    "plant.short.orange": "برتقال",
    "plant.rule.apple": "تركيز 10–19 دقيقة",
    "plant.rule.banana": "تركيز 20–39 دقيقة",
    "plant.rule.orange": "تركيز 40 دقيقة أو أكثر",
    "plant.empty": "حوض فارغ",
    "plant.level1": "المستوى 1 · برعم",
    "plant.level2": "المستوى 2 · تنمو",
    "plant.level3": "المستوى 3 · شبه ناضجة",
    "plant.reward": "عند 10/10 → {fruit}",
    "plant.harvested": "تم الحصاد · في سلّتك",
    "plant.progress": "نمو {plant}",
    "fruit.apple": "تفاحة",
    "fruit.banana": "موزة",
    "fruit.orange": "برتقالة",
    "timer.title": "مؤقّت الدراسة",
    "timer.modesLabel": "وضع المؤقّت",
    "timer.focus": "تركيز",
    "timer.break": "استراحة",
    "timer.focusBtn": "تركيز {n}",
    "timer.breakBtn": "استراحة {n}",
    "timer.start": "ابدأ",
    "timer.pause": "إيقاف",
    "timer.reset": "إعادة ضبط",
    "timer.durationLabel": "مدة المؤقّت بالدقائق",
    "timer.focusMinutesAria": "دقائق التركيز",
    "timer.breakMinutesAria": "دقائق الاستراحة",
    "timer.minutes": "دقيقة",
    "timer.focusDoneTitle": "انتهى وقت التركيز!",
    "timer.breakStarted": "بدأ وقت الاستراحة تلقائيًا — {minutes} دقيقة. خد نفسك وارتاح.",
    "timer.breakDoneTitle": "انتهى وقت الاستراحة!",
    "timer.cycleDone": "توقّف المؤقّت — اضغط ابدأ لبدء دورة جديدة.",
    "timer.noticeDismiss": "إغلاق الإشعار",
    "timer.farmGrow": "{plant} +1 — الآن {n}/10",
    "timer.farmHarvest": "🎉 حصاد! {fruit} محفوظة في مزرعتك.",
    "timer.farmTooShort": "أقل من 10 دقائق — لم تنمُ أي نبتة. جرّب 10 دقائق أو أكثر!",
    "streak.title": "سلسلة التركيز",
    "streak.locked": "مقفلة",
    "streak.lockedHint": "ركّز لمدة ساعة كاملة لتشغيل سلسلتك · {done}/{goal} دقيقة",
    "streak.day": "يوم واحد",
    "streak.days": "{n} أيام",
    "streak.keepToday": "ركّزت اليوم — حافظ على السلسلة غدًا!",
    "streak.keepTomorrow": "ركّز اليوم لتبقى سلسلتك مستمرة.",
    "streak.broken": "انقطعت السلسلة — أنهِ جلسة تركيز اليوم لتبدأ من جديد.",
    "streak.bestOne": "أطول سلسلة: يوم واحد",
    "streak.best": "أطول سلسلة: {n} أيام",
    "streak.aria": "تقدّم سلسلة التركيز",
    "water.title": "بركة المزرعة",
    "water.lockedHint": "أكمل سلسلة التركيز لفتح الماء · {done}/{goal} دقيقة",
    "water.readyHint": "اسقِ نباتاتك",
    "water.wateredToday": "سقيت النباتات اليوم — عُد غدًا",
    "songs.title": "أصوات هادئة",
    "songs.toggleOn": "🔊 تشغيل الصوت",
    "songs.toggleOff": "🔇 إيقاف الصوت",
    "songs.hint": "اضغط على صوت للدراسة معه.",
    "songs.playing": "يُشغَّل الآن: {name}",
    "songs.credits": "تسجيلات حقيقية · مصادر الأصوات",
    "sound.rain": "مطر",
    "sound.ocean": "محيط",
    "sound.fire": "حطب مشتعل",
    "sound.8hz": "8 هرتز",
    "sound.8hzHint": "موجة ثيتا ثنائية الأذن بتردد 8 هرتز — الأفضل مع سماعات",
    "sound.night": "ليل",
    "onboarding.label": "إعداد المزرعة",
    "onboarding.step1": "الخطوة 1 من 3",
    "onboarding.step2": "الخطوة 2 من 3",
    "onboarding.step3": "الخطوة 3 من 3",
    "step1.title": "سمِّ مزرعتك",
    "step1.copy": "مرحبًا بك في Lazy List! أنهِ مؤقّتات التركيز لتنمو مزرعتك. ماذا نسميها؟",
    "farmName.placeholder": "مثال: حديقة الأرز",
    "farmName.aria": "اسم المزرعة",
    "general.continue": "متابعة",
    "step2.title": "اختر صوتًا هادئًا",
    "step2.copy": "اختر صوتًا حقيقيًا للدراسة معه. يمكنك تغييره في أي وقت.",
    "step3.copy": "أنهِ مؤقّت تركيز لتنمو حديقتك. مدة التركيز هي التي تحدد أي نبتة ستنمو:",
    "step3.grow": "كل جلسة تركيز منتهية مدتها 10 دقائق أو أكثر تزيد النبتة +1. أكملها إلى 10/10 فتتحوّل إلى فاكهة تبقى في مزرعتك!",
    "step3.extra": "على اليمين مؤقّت دراسة كبير بمدد تختارها أنت، وخمسة أصوات حقيقية، ومظهر تلقائي للنهار والليل.",
    "intro.done": "زيارة مزرعتي",
    "meta.overdue": "متأخرة · {date}",
    "meta.dueToday": "مستحقة اليوم",
    "meta.due": "الاستحقاق {date}",
    "sky.autoDay": "تلقائي · نهار",
    "sky.autoNight": "تلقائي · ليل",
    "sky.dayMode": "الوضع النهاري",
    "sky.nightMode": "الوضع الليلي",
    "a11y.markDone": "تحديد المهمة كمنجزة",
    "a11y.deleteTask": "حذف المهمة",
    "a11y.editTask": "تعديل المهمة",
    "character.pick": "اختر شخصيتك",
    "character.male": "ميلو",
    "character.female": "بيرلا",
    "character.maleTag": "ولد",
    "character.femaleTag": "بنت",
    "character.idle": "بانتظارك!",
    "character.focus": "بالتوفيق!",
    "character.rest": "استراحة سعيدة!",
    "menu.title": "القائمة",
    "menu.open": "افتح القائمة",
    "menu.close": "أغلق القائمة",
    "menu.timerTitle": "مدة مؤقت الدراسة",
    "menu.dataTitle": "بياناتك",
    "menu.resetHint": "امسح مهامك ومزرعتك وإعداداتك وسجّل خروجك من هذا الجهاز.",
    "menu.reset": "إعادة تعيين كل شيء",
    "menu.resetConfirm": "اضغط مرة أخرى لمسح كل شيء",
    "leaderboard.title": "المتصدرون",
    "leaderboard.week": "هذا الأسبوع",
    "leaderboard.all": "كل الأوقات",
    "leaderboard.accountNote": "اسم المستخدم بتاعك هو اللي بيظهر في القائمة.",
    "leaderboard.timeNote": "الحد اليومي ولوحة الأسبوع بيتصفّروا الساعة 12 بالليل بتوقيت UTC. سلسلة مزرعتك بتتبع ساعة التطبيق الموثوقة، وسلسلة المتصدرين بتستخدم UTC.",
    "leaderboard.loading": "جارٍ التحميل…",
    "leaderboard.error": "تعذّر تحميل المتصدرين. تحقق من اتصالك وحاول مرة أخرى.",
    "leaderboard.errorServer": "حدثت مشكلة في الخادم أثناء تحميل المتصدرين. حاول مرة أخرى بعد قليل.",
    "leaderboard.retry": "حاول مرة أخرى",
    "leaderboard.empty": "لا أحد على القائمة بعد. كن الأول!",
    "leaderboard.anonymous": "مجهول",
    "leaderboard.yourRank": "ترتيبك: #{rank} · {minutes} دقيقة",
    "leaderboard.unranked": "أكمل جلسة تركيز لتدخل القائمة.",
    "leaderboard.minShort": "دقيقة",
    "leaderboard.streakTitle": "سلسلة الأيام",
    "account.title": "الحساب",
    "account.signedInAs": "مسجّل الدخول باسم {name}",
    "account.logout": "تسجيل الخروج",
    "account.logoutOthers": "تسجيل الخروج من الأجهزة الأخرى",
    "account.logoutOthersBusy": "جارٍ تسجيل الخروج…",
    "account.logoutOthersDone": "تم تسجيل الخروج من الأجهزة الأخرى.",
    "account.changePassword": "تغيير كلمة المرور",
    "account.changePasswordHint": "تغيير كلمة المرور هيسجّل خروجك من الأجهزة التانية.",
    "account.currentPassword": "كلمة المرور الحالية",
    "account.currentPasswordPlaceholder": "اكتب كلمة المرور الحالية",
    "account.newPassword": "كلمة المرور الجديدة",
    "account.confirmNewPassword": "تأكيد كلمة المرور الجديدة",
    "account.changePasswordBtn": "حدّث كلمة المرور",
    "account.changePasswordBusy": "جارٍ التحديث…",
    "account.changePasswordDone": "تم تغيير كلمة المرور، وتم تسجيل الخروج من الأجهزة التانية.",
    "account.wrongPassword": "كلمة المرور دي غير صحيحة.",
    "account.samePassword": "اختار كلمة مرور جديدة مختلفة عن الحالية.",
    "account.passwordRequired": "اكتب كلمة المرور.",
    "account.passwordPlaceholder": "اكتب كلمة المرور",
    "account.deleteAccount": "حذف الحساب",
    "account.deleteHint": "ده هيمسح حسابك وسجل تركيزك على الخادم نهائيًا. المهام والمزرعة على الجهاز ده هتفضل زي ما هي.",
    "account.deleteAccountBtn": "احذف حسابي",
    "account.deleteAccountBusy": "جارٍ الحذف…",
    "account.deleted": "تم حذف حسابك.",
    "auth.tabsLabel": "الحساب",
    "auth.signupTab": "إنشاء حساب",
    "auth.loginTab": "تسجيل الدخول",
    "auth.signupTitle": "أنشئ حسابك",
    "auth.loginTitle": "أهلًا بعودتك",
    "auth.signupCopy": "أنشئ حسابًا مجانيًا باسم مستخدم وكلمة مرور. لا حاجة إلى بريد إلكتروني.",
    "auth.loginCopy": "سجّل الدخول باسم المستخدم وكلمة المرور للمتابعة.",
    "auth.usernameLabel": "اسم المستخدم",
    "auth.usernamePlaceholder": "مثلًا: بيرلا",
    "auth.usernameHint": "من حرفين إلى 16 حرفًا. هذا هو الاسم الذي يظهر في قائمة المتصدرين.",
    "auth.passwordLabel": "كلمة المرور",
    "auth.passwordPlaceholder": "6 أحرف على الأقل",
    "auth.confirmPasswordLabel": "تأكيد كلمة المرور",
    "auth.confirmPasswordPlaceholder": "أعد كتابة كلمة المرور",
    "auth.showPassword": "إظهار",
    "auth.hidePassword": "إخفاء",
    "auth.passwordMismatch": "كلمتا المرور غير متطابقتين.",
    "auth.signupBtn": "إنشاء حساب",
    "auth.loginBtn": "تسجيل الدخول",
    "auth.signingUp": "جارٍ إنشاء الحساب…",
    "auth.loggingIn": "جارٍ تسجيل الدخول…",
    "auth.usernameInvalid": "استخدم من حرفين إلى 16 حرفًا أو رقمًا، بدون روابط.",
    "auth.usernameBanned": "الاسم ده فيه كلمة غير مسموحة. جرّب اسمًا آخر.",
    "auth.passwordTooShort": "كلمة المرور يجب أن تكون 6 أحرف على الأقل.",
    "auth.usernameTaken": "اسم المستخدم هذا محجوز بالفعل. جرّب اسمًا آخر.",
    "auth.badCredentials": "اسم المستخدم أو كلمة المرور غير صحيحة.",
    "auth.sessionExpired": "انتهت جلستك. سجّل الدخول مرة أخرى.",
    "auth.offline": "تعذّر الوصول إلى الخادم. تحقق من اتصالك وحاول مرة أخرى.",
    "auth.serverError": "حدثت مشكلة في الخادم. حاول مرة أخرى بعد قليل.",
    "auth.rateLimited": "محاولات كتير جدًا. استنى شوية وحاول مرة أخرى.",
    "auth.dataNote": "مهامك ومزرعتك على هذا الجهاز ستبقى كما هي.",
    "offline.message": "أنت غير متصل بالإنترنت — Lazy List شغّال عادي. جلسات التركيز هتتزامن أول ما النت يرجع.",
    "menu.introTitle": "فيديو التعريف",
    "intro.replayHint": "أعد مشاهدة فيديو التعريف في أي وقت.",
    "intro.replay": "مشاهدة فيديو التعريف",
    "intro.kicker": "مرحبًا",
    "intro.title": "نظرة سريعة على Lazy List",
    "intro.copy": "شاهد هذا الفيديو القصير حتى النهاية لفتح مزرعتك ومؤقّت الدراسة.",
    "intro.videoLabel": "فيديو التعريف بـ Lazy List",
    "intro.fallback": "متصفحك لا يستطيع تشغيل هذا الفيديو.",
    "intro.statusRequired": "شاهد الفيديو حتى النهاية للمتابعة.",
    "intro.statusWatched": "انتهى الفيديو — يمكنك المتابعة.",
    "intro.statusReplay": "لقد شاهدت هذا الفيديو بالفعل — يمكنك إغلاقه في أي وقت.",
    "intro.loading": "جارٍ تحميل الفيديو…",
    "intro.error": "تعذّر تحميل الفيديو. تحقق من اتصالك وحاول مرة أخرى.",
    "intro.retry": "حاول مرة أخرى",
    "intro.continue": "متابعة",
    "intro.back": "العودة إلى التطبيق",
    "intro.hint": "تحتاج مشاهدته مرة واحدة فقط. يمكنك إعادة تشغيله في أي وقت من القائمة.",
  },
  fr: {
    "app.title": "Lazy List — À faire",
    "app.subtitle": "Sortez tout de votre tête.",
    "topbar.skyTitle": "Auto suit votre heure locale : jour de 6:00 à 18:00, nuit ensuite",
    "topbar.appearance": "Apparence",
    "lang.label": "Langue",
    "theme.auto": "Auto",
    "theme.day": "☀️ Jour",
    "theme.night": "🌙 Nuit",
    "tasks.newLabel": "Nouvelle tâche",
    "tasks.placeholder": "Que faut-il faire ?",
    "tasks.dueLabel": "Date d'échéance",
    "tasks.dueTitle": "Choisissez une date pour cette tâche à venir",
    "tasks.add": "Ajouter",
    "tasks.placeholderUpcoming": "Qu'est-ce qui arrive bientôt ?",
    "tasks.placeholderDelayed": "Ajouter une tâche pour aujourd'hui…",
    "tasks.dateRequired": "Choisissez une date pour cette tâche à venir.",
    "tasks.dateFuture": "Les tâches à venir doivent avoir une date après aujourd'hui.",
    "topics.label": "Sections des tâches",
    "topic.today": "Aujourd'hui",
    "topic.upcoming": "À venir",
    "topic.delayed": "En retard",
    "todayTabs.label": "Tâches d'aujourd'hui",
    "today.active": "En cours",
    "today.done": "Terminées",
    "tasks.clear": "Effacer les terminées",
    "task.edit": "modifier",
    "empty.initial": "Rien pour l'instant — ajoutez votre première tâche ci-dessus.",
    "empty.active": "Aucune tâche active pour aujourd'hui. Beau travail !",
    "empty.done": "Rien de terminé pour l'instant.",
    "empty.upcoming": "Aucune tâche à venir — ajoutez-en une avec une date ci-dessus.",
    "empty.delayed": "Rien en retard — vous êtes à jour !",
    "count.done": "{done} sur {total} terminées",
    "farm.defaultName": "Ma ferme",
    "farm.hint": "Terminez un minuteur de concentration pour faire pousser de vraies plantes : 10–19 min → pommier, 20–39 min → bananier, 40 min et plus → oranger. 10 sessions = récolte !",
    "farm.harvestCount": "Fruits : {n}",
    "farm.boardTitle": "Développement des plantes",
    "farm.next": "Concentration {minutes} min → {plant}",
    "farm.nextNone": "Concentration {minutes} min → aucune plante (minimum 10 min)",
    "farm.basket": "Fruits conservés dans votre ferme",
    "farm.basketItem": "{fruit} : {n}",
    "plant.apple": "Pommier",
    "plant.banana": "Bananier",
    "plant.orange": "Oranger",
    "plant.short.apple": "Pomme",
    "plant.short.banana": "Banane",
    "plant.short.orange": "Orange",
    "plant.rule.apple": "Concentration 10–19 min",
    "plant.rule.banana": "Concentration 20–39 min",
    "plant.rule.orange": "Concentration 40 min et +",
    "plant.empty": "Emplacement vide",
    "plant.level1": "Niveau 1 · Pousse",
    "plant.level2": "Niveau 2 · En croissance",
    "plant.level3": "Niveau 3 · Presque mûre",
    "plant.reward": "À 10/10 → {fruit}",
    "plant.harvested": "Récolté · dans votre panier",
    "plant.progress": "Croissance : {plant}",
    "fruit.apple": "pomme",
    "fruit.banana": "banane",
    "fruit.orange": "orange",
    "timer.title": "Minuteur d'étude",
    "timer.modesLabel": "Mode du minuteur",
    "timer.focus": "Concentration",
    "timer.break": "Pause",
    "timer.focusBtn": "Concentration {n}",
    "timer.breakBtn": "Pause {n}",
    "timer.start": "Démarrer",
    "timer.pause": "Mettre en pause",
    "timer.reset": "Réinitialiser",
    "timer.durationLabel": "Durée du minuteur en minutes",
    "timer.focusMinutesAria": "Minutes de concentration",
    "timer.breakMinutesAria": "Minutes de pause",
    "timer.minutes": "min",
    "timer.focusDoneTitle": "Session de concentration terminée !",
    "timer.breakStarted": "La pause a commencé automatiquement — {minutes} min. Étirez-vous et détendez-vous.",
    "timer.breakDoneTitle": "La pause est terminée !",
    "timer.cycleDone": "Minuteur arrêté — appuyez sur Démarrer pour un nouveau cycle.",
    "timer.noticeDismiss": "Fermer la notification",
    "timer.farmGrow": "{plant} +1 — maintenant {n}/10",
    "timer.farmHarvest": "🎉 Récolte ! Votre {fruit} est conservée dans la ferme.",
    "timer.farmTooShort": "Moins de 10 min — aucune plante n'a poussé. Essayez 10 min ou plus !",
    "streak.title": "Série de concentration",
    "streak.locked": "Verrouillée",
    "streak.lockedHint": "Concentrez-vous 1 heure au total pour activer votre série · {done}/{goal} min",
    "streak.day": "1 jour",
    "streak.days": "{n} jours",
    "streak.keepToday": "Vous vous êtes concentré aujourd'hui — gardez la flamme demain !",
    "streak.keepTomorrow": "Concentrez-vous aujourd'hui pour garder votre série.",
    "streak.broken": "Série interrompue — terminez une session de concentration aujourd'hui pour recommencer.",
    "streak.bestOne": "Meilleure série : 1 jour",
    "streak.best": "Meilleure série : {n} jours",
    "streak.aria": "Progression de la série de concentration",
    "water.title": "Étang de la ferme",
    "water.lockedHint": "Terminez votre série pour débloquer l'eau · {done}/{goal} min",
    "water.readyHint": "Arrosez vos plantes",
    "water.wateredToday": "Plantes arrosées aujourd'hui — revenez demain",
    "songs.title": "Sons apaisants",
    "songs.toggleOn": "🔊 Son activé",
    "songs.toggleOff": "🔇 Son coupé",
    "songs.hint": "Touchez un son pour étudier avec.",
    "songs.playing": "Lecture : {name}",
    "songs.credits": "Vrais enregistrements · Crédits des sons",
    "sound.rain": "Pluie",
    "sound.ocean": "Océan",
    "sound.fire": "Bois en feu",
    "sound.8hz": "8 Hz",
    "sound.8hzHint": "Onde thêta binaurale de 8 Hz — idéale au casque",
    "sound.night": "Nuit",
    "onboarding.label": "Configuration de la ferme",
    "onboarding.step1": "Étape 1 sur 3",
    "onboarding.step2": "Étape 2 sur 3",
    "onboarding.step3": "Étape 3 sur 3",
    "step1.title": "Nommez votre ferme",
    "step1.copy": "Bienvenue sur Lazy List ! Terminez des minuteurs de concentration pour faire pousser votre ferme. Comment l'appeler ?",
    "farmName.placeholder": "ex. Bosquet de cèdres",
    "farmName.aria": "Nom de la ferme",
    "general.continue": "Continuer",
    "step2.title": "Choisissez un son apaisant",
    "step2.copy": "Choisissez un vrai son pour étudier. Vous pouvez le changer à tout moment.",
    "step3.copy": "Terminez un minuteur de concentration pour faire pousser votre jardin. La durée de concentration décide de la plante :",
    "step3.grow": "Chaque session de concentration terminée de 10 min ou plus fait pousser cette plante +1. Atteignez 10/10 et elle devient un fruit qui reste dans votre ferme !",
    "step3.extra": "À droite, un grand minuteur d'étude avec vos propres minutes, cinq vrais sons et un thème Auto jour/nuit.",
    "intro.done": "Voir ma ferme",
    "meta.overdue": "En retard · {date}",
    "meta.dueToday": "Pour aujourd'hui",
    "meta.due": "Pour le {date}",
    "sky.autoDay": "Auto · Jour",
    "sky.autoNight": "Auto · Nuit",
    "sky.dayMode": "Mode jour",
    "sky.nightMode": "Mode nuit",
    "a11y.markDone": "Marquer la tâche comme terminée",
    "a11y.deleteTask": "Supprimer la tâche",
    "a11y.editTask": "Modifier la tâche",
    "character.pick": "Choisissez votre personnage",
    "character.male": "Milo",
    "character.female": "Perla",
    "character.maleTag": "Garçon",
    "character.femaleTag": "Fille",
    "character.idle": "Quand vous voulez !",
    "character.focus": "Vous allez y arriver !",
    "character.rest": "Profitez de la pause !",
    "menu.title": "Menu",
    "menu.open": "Ouvrir le menu",
    "menu.close": "Fermer le menu",
    "menu.timerTitle": "Durées du minuteur d'étude",
    "menu.dataTitle": "Vos données",
    "menu.resetHint": "Effacez vos tâches, votre ferme, vos réglages et déconnectez-vous sur cet appareil.",
    "menu.reset": "Tout réinitialiser",
    "menu.resetConfirm": "Appuyez encore pour tout effacer",
    "leaderboard.title": "Classement",
    "leaderboard.week": "Cette semaine",
    "leaderboard.all": "Depuis le début",
    "leaderboard.accountNote": "Votre nom d'utilisateur est le nom affiché au classement.",
    "leaderboard.timeNote": "La limite quotidienne et le classement hebdomadaire se réinitialisent à 00:00 UTC. Votre série de ferme suit l'horloge vérifiée de l'application ; la série du classement utilise UTC.",
    "leaderboard.loading": "Chargement…",
    "leaderboard.error": "Impossible de charger le classement. Vérifiez votre connexion et réessayez.",
    "leaderboard.errorServer": "Le serveur n'a pas pu charger le classement. Réessayez dans un instant.",
    "leaderboard.retry": "Réessayer",
    "leaderboard.empty": "Personne n'est encore au classement. Soyez le premier !",
    "leaderboard.anonymous": "Anonyme",
    "leaderboard.yourRank": "Votre rang : #{rank} · {minutes} min",
    "leaderboard.unranked": "Terminez une session de concentration pour rejoindre le classement.",
    "leaderboard.minShort": "min",
    "leaderboard.streakTitle": "Série de jours",
    "account.title": "Compte",
    "account.signedInAs": "Connecté en tant que {name}",
    "account.logout": "Se déconnecter",
    "account.logoutOthers": "Déconnecter les autres appareils",
    "account.logoutOthersBusy": "Déconnexion…",
    "account.logoutOthersDone": "Les autres appareils ont été déconnectés.",
    "account.changePassword": "Changer le mot de passe",
    "account.changePasswordHint": "Changer votre mot de passe vous déconnecte des autres appareils.",
    "account.currentPassword": "Mot de passe actuel",
    "account.currentPasswordPlaceholder": "Votre mot de passe actuel",
    "account.newPassword": "Nouveau mot de passe",
    "account.confirmNewPassword": "Confirmer le nouveau mot de passe",
    "account.changePasswordBtn": "Mettre à jour le mot de passe",
    "account.changePasswordBusy": "Mise à jour…",
    "account.changePasswordDone": "Mot de passe modifié. Les autres appareils ont été déconnectés.",
    "account.wrongPassword": "Ce mot de passe est incorrect.",
    "account.samePassword": "Choisissez un nouveau mot de passe différent de l'actuel.",
    "account.passwordRequired": "Saisissez votre mot de passe.",
    "account.passwordPlaceholder": "Saisissez votre mot de passe",
    "account.deleteAccount": "Supprimer le compte",
    "account.deleteHint": "Cela supprime définitivement votre compte et votre historique de concentration sur le serveur. Les tâches et la ferme sur cet appareil restent.",
    "account.deleteAccountBtn": "Supprimer mon compte",
    "account.deleteAccountBusy": "Suppression…",
    "account.deleted": "Votre compte a été supprimé.",
    "auth.tabsLabel": "Compte",
    "auth.signupTab": "Créer un compte",
    "auth.loginTab": "Se connecter",
    "auth.signupTitle": "Créez votre compte",
    "auth.loginTitle": "Bon retour",
    "auth.signupCopy": "Créez un compte gratuit avec un nom d'utilisateur et un mot de passe. Aucun e-mail requis.",
    "auth.loginCopy": "Connectez-vous avec votre nom d'utilisateur et votre mot de passe pour continuer.",
    "auth.usernameLabel": "Nom d'utilisateur",
    "auth.usernamePlaceholder": "ex. Perla",
    "auth.usernameHint": "2 à 16 caractères. C'est le nom affiché au classement.",
    "auth.passwordLabel": "Mot de passe",
    "auth.passwordPlaceholder": "Au moins 6 caractères",
    "auth.confirmPasswordLabel": "Confirmer le mot de passe",
    "auth.confirmPasswordPlaceholder": "Retapez-le",
    "auth.showPassword": "Afficher",
    "auth.hidePassword": "Masquer",
    "auth.passwordMismatch": "Les deux mots de passe ne correspondent pas.",
    "auth.signupBtn": "Créer un compte",
    "auth.loginBtn": "Se connecter",
    "auth.signingUp": "Création du compte…",
    "auth.loggingIn": "Connexion…",
    "auth.usernameInvalid": "Utilisez 2 à 16 lettres ou chiffres, sans liens.",
    "auth.usernameBanned": "Ce nom contient un mot qui n'est pas autorisé. Essayez-en un autre.",
    "auth.passwordTooShort": "Le mot de passe doit contenir au moins 6 caractères.",
    "auth.usernameTaken": "Ce nom d'utilisateur est déjà pris. Essayez-en un autre.",
    "auth.badCredentials": "Nom d'utilisateur ou mot de passe incorrect.",
    "auth.sessionExpired": "Votre session a expiré. Veuillez vous reconnecter.",
    "auth.offline": "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    "auth.serverError": "Le serveur a rencontré un problème. Réessayez dans un instant.",
    "auth.rateLimited": "Trop de tentatives. Patientez quelques minutes puis réessayez.",
    "auth.dataNote": "Vos tâches et votre ferme sur cet appareil restent intactes.",
    "offline.message": "Vous êtes hors ligne — Lazy List fonctionne quand même. Les sessions de concentration seront synchronisées dès votre retour en ligne.",
    "menu.introTitle": "Vidéo de présentation",
    "intro.replayHint": "Revoyez la vidéo de présentation à tout moment.",
    "intro.replay": "Revoir la vidéo de présentation",
    "intro.kicker": "Bienvenue",
    "intro.title": "Un aperçu de Lazy List",
    "intro.copy": "Regardez cette courte vidéo jusqu'à la fin pour débloquer votre ferme et votre minuteur d'étude.",
    "intro.videoLabel": "Vidéo de présentation de Lazy List",
    "intro.fallback": "Votre navigateur ne peut pas lire cette vidéo.",
    "intro.statusRequired": "Regardez la vidéo jusqu'à la fin pour continuer.",
    "intro.statusWatched": "Vidéo terminée — vous pouvez continuer.",
    "intro.statusReplay": "Vous avez déjà regardé cette vidéo — fermez-la quand vous voulez.",
    "intro.loading": "Chargement de la vidéo…",
    "intro.error": "Impossible de charger la vidéo. Vérifiez votre connexion et réessayez.",
    "intro.retry": "Réessayer",
    "intro.continue": "Continuer",
    "intro.back": "Retour à l'application",
    "intro.hint": "Vous ne devez le regarder qu'une seule fois. Vous pouvez le revoir à tout moment depuis le menu.",
  },
  pt: {
    "app.title": "Lazy List — Tarefas",
    "app.subtitle": "Tire tudo da cabeça.",
    "topbar.skyTitle": "Auto segue sua hora local: dia das 6:00 às 18:00, noite depois disso",
    "topbar.appearance": "Aparência",
    "lang.label": "Idioma",
    "theme.auto": "Auto",
    "theme.day": "☀️ Dia",
    "theme.night": "🌙 Noite",
    "tasks.newLabel": "Nova tarefa",
    "tasks.placeholder": "O que precisa ser feito?",
    "tasks.dueLabel": "Prazo",
    "tasks.dueTitle": "Escolha uma data para esta tarefa futura",
    "tasks.add": "Adicionar",
    "tasks.placeholderUpcoming": "O que vem por aí?",
    "tasks.placeholderDelayed": "Adicione uma tarefa para hoje…",
    "tasks.dateRequired": "Escolha uma data para esta tarefa futura.",
    "tasks.dateFuture": "Tarefas futuras precisam de uma data depois de hoje.",
    "topics.label": "Seções de tarefas",
    "topic.today": "Hoje",
    "topic.upcoming": "Próximas",
    "topic.delayed": "Atrasadas",
    "todayTabs.label": "Tarefas de hoje",
    "today.active": "Ativas",
    "today.done": "Concluídas",
    "tasks.clear": "Limpar concluídas",
    "task.edit": "editar",
    "empty.initial": "Nada aqui ainda — adicione sua primeira tarefa acima.",
    "empty.active": "Nenhuma tarefa ativa para hoje. Bom trabalho!",
    "empty.done": "Nada concluído ainda.",
    "empty.upcoming": "Nenhuma tarefa futura ainda — adicione uma com data acima.",
    "empty.delayed": "Nada atrasado — você está em dia!",
    "count.done": "{done} de {total} concluídas",
    "farm.defaultName": "Minha Fazenda",
    "farm.hint": "Conclua um timer de foco para cultivar plantas de verdade: 10–19 min → macieira, 20–39 min → bananeira, 40+ min → laranjeira. 10 sessões = colheita!",
    "farm.harvestCount": "Frutas: {n}",
    "farm.boardTitle": "Desenvolvimento das plantas",
    "farm.next": "Foco {minutes} min → {plant}",
    "farm.nextNone": "Foco {minutes} min → sem planta (precisa de 10+ min)",
    "farm.basket": "Frutas guardadas na sua fazenda",
    "farm.basketItem": "{fruit}: {n}",
    "plant.apple": "Macieira",
    "plant.banana": "Bananeira",
    "plant.orange": "Laranjeira",
    "plant.short.apple": "Maçã",
    "plant.short.banana": "Banana",
    "plant.short.orange": "Laranja",
    "plant.rule.apple": "Foco 10–19 min",
    "plant.rule.banana": "Foco 20–39 min",
    "plant.rule.orange": "Foco 40+ min",
    "plant.empty": "Canteiro vazio",
    "plant.level1": "Nível 1 · Broto",
    "plant.level2": "Nível 2 · Crescendo",
    "plant.level3": "Nível 3 · Quase madura",
    "plant.reward": "Em 10/10 → {fruit}",
    "plant.harvested": "Colhida · na sua cesta",
    "plant.progress": "Crescimento de {plant}",
    "fruit.apple": "maçã",
    "fruit.banana": "banana",
    "fruit.orange": "laranja",
    "timer.title": "Timer de Estudos",
    "timer.modesLabel": "Modo do timer",
    "timer.focus": "Foco",
    "timer.break": "Pausa",
    "timer.focusBtn": "Foco {n}",
    "timer.breakBtn": "Pausa {n}",
    "timer.start": "Iniciar",
    "timer.pause": "Pausar",
    "timer.reset": "Reiniciar",
    "timer.durationLabel": "Duração do timer em minutos",
    "timer.focusMinutesAria": "Minutos de foco",
    "timer.breakMinutesAria": "Minutos de pausa",
    "timer.minutes": "min",
    "timer.focusDoneTitle": "Sessão de foco concluída!",
    "timer.breakStarted": "A pausa começou automaticamente — {minutes} min. Alongue-se e relaxe.",
    "timer.breakDoneTitle": "A pausa acabou!",
    "timer.cycleDone": "Timer parado — pressione Iniciar para um novo ciclo.",
    "timer.noticeDismiss": "Fechar notificação",
    "timer.farmGrow": "{plant} +1 — agora {n}/10",
    "timer.farmHarvest": "🎉 Colheita! Sua {fruit} foi guardada na fazenda.",
    "timer.farmTooShort": "Menos de 10 min — nenhuma planta cresceu. Tente 10 min ou mais!",
    "streak.title": "Sequência de foco",
    "streak.locked": "Bloqueada",
    "streak.lockedHint": "Foque 1 hora no total para ativar sua sequência · {done}/{goal} min",
    "streak.day": "1 dia",
    "streak.days": "{n} dias",
    "streak.keepToday": "Você focou hoje — mantenha a chama acesa amanhã!",
    "streak.keepTomorrow": "Foque hoje para manter sua sequência viva.",
    "streak.broken": "Sequência quebrada — conclua uma sessão de foco hoje para recomeçar.",
    "streak.bestOne": "Melhor sequência: 1 dia",
    "streak.best": "Melhor sequência: {n} dias",
    "streak.aria": "Progresso da sequência de foco",
    "water.title": "Lago da fazenda",
    "water.lockedHint": "Complete sua sequência para liberar a água · {done}/{goal} min",
    "water.readyHint": "Regue suas plantas",
    "water.wateredToday": "Plantas regadas hoje — volte amanhã",
    "songs.title": "Sons Calmos",
    "songs.toggleOn": "🔊 Som ligado",
    "songs.toggleOff": "🔇 Som desligado",
    "songs.hint": "Toque em um som para estudar com ele.",
    "songs.playing": "Tocando agora: {name}",
    "songs.credits": "Gravações reais · Créditos dos sons",
    "sound.rain": "Chuva",
    "sound.ocean": "Oceano",
    "sound.fire": "Bosque em Chamas",
    "sound.8hz": "8 Hz",
    "sound.8hzHint": "Onda teta binaural de 8 Hz — melhor com fones de ouvido",
    "sound.night": "Noite",
    "onboarding.label": "Configuração da fazenda",
    "onboarding.step1": "Passo 1 de 3",
    "onboarding.step2": "Passo 2 de 3",
    "onboarding.step3": "Passo 3 de 3",
    "step1.title": "Dê um nome à sua fazenda",
    "step1.copy": "Bem-vindo ao Lazy List! Conclua timers de foco para cultivar sua fazenda. Como devemos chamá-la?",
    "farmName.placeholder": "ex.: Bosque de Cedros",
    "farmName.aria": "Nome da fazenda",
    "general.continue": "Continuar",
    "step2.title": "Escolha um som calmo",
    "step2.copy": "Escolha um som real para estudar. Você pode mudar quando quiser.",
    "step3.copy": "Conclua um timer de foco para cultivar seu jardim. A duração do foco decide qual planta cresce:",
    "step3.grow": "Cada sessão de foco concluída de 10+ min faz essa planta crescer +1. Chegue a 10/10 e ela vira uma fruta que fica na sua fazenda!",
    "step3.extra": "À direita há um timer de estudos grande com seus próprios minutos, cinco sons reais e um tema Auto dia/noite.",
    "intro.done": "Visitar minha fazenda",
    "meta.overdue": "Atrasada · {date}",
    "meta.dueToday": "Para hoje",
    "meta.due": "Para {date}",
    "sky.autoDay": "Auto · Dia",
    "sky.autoNight": "Auto · Noite",
    "sky.dayMode": "Modo dia",
    "sky.nightMode": "Modo noite",
    "a11y.markDone": "Marcar tarefa como concluída",
    "a11y.deleteTask": "Excluir tarefa",
    "a11y.editTask": "Editar tarefa",
    "character.pick": "Escolha seu personagem",
    "character.male": "Milo",
    "character.female": "Perla",
    "character.maleTag": "Menino",
    "character.femaleTag": "Menina",
    "character.idle": "Vamos nessa?",
    "character.focus": "Você consegue!",
    "character.rest": "Aproveite a pausa!",
    "menu.title": "Menu",
    "menu.open": "Abrir o menu",
    "menu.close": "Fechar o menu",
    "menu.timerTitle": "Durações do timer de estudo",
    "menu.dataTitle": "Seus dados",
    "menu.resetHint": "Apague suas tarefas, sua fazenda, suas configurações e saia da conta neste dispositivo.",
    "menu.reset": "Redefinir tudo",
    "menu.resetConfirm": "Toque novamente para apagar tudo",
    "leaderboard.title": "Classificação",
    "leaderboard.week": "Esta semana",
    "leaderboard.all": "Todo o período",
    "leaderboard.accountNote": "Seu nome de usuário é o nome exibido no ranking.",
    "leaderboard.timeNote": "O limite diário e o ranking semanal são reiniciados às 00:00 UTC. Sua sequência da fazenda segue o relógio verificado do app; a sequência do ranking usa UTC.",
    "leaderboard.loading": "Carregando…",
    "leaderboard.error": "Não foi possível carregar o ranking. Verifique sua conexão e tente novamente.",
    "leaderboard.errorServer": "O servidor teve um problema ao carregar o ranking. Tente novamente em instantes.",
    "leaderboard.retry": "Tentar novamente",
    "leaderboard.empty": "Ninguém no ranking ainda. Seja o primeiro!",
    "leaderboard.anonymous": "Anônimo",
    "leaderboard.yourRank": "Sua posição: #{rank} · {minutes} min",
    "leaderboard.unranked": "Conclua uma sessão de foco para entrar no ranking.",
    "leaderboard.minShort": "min",
    "leaderboard.streakTitle": "Sequência de dias",
    "account.title": "Conta",
    "account.signedInAs": "Conectado como {name}",
    "account.logout": "Sair",
    "account.logoutOthers": "Sair dos outros dispositivos",
    "account.logoutOthersBusy": "Saindo…",
    "account.logoutOthersDone": "Os outros dispositivos foram desconectados.",
    "account.changePassword": "Alterar senha",
    "account.changePasswordHint": "Alterar sua senha desconecta você dos outros dispositivos.",
    "account.currentPassword": "Senha atual",
    "account.currentPasswordPlaceholder": "Sua senha atual",
    "account.newPassword": "Nova senha",
    "account.confirmNewPassword": "Confirmar nova senha",
    "account.changePasswordBtn": "Atualizar senha",
    "account.changePasswordBusy": "Atualizando…",
    "account.changePasswordDone": "Senha alterada. Os outros dispositivos foram desconectados.",
    "account.wrongPassword": "Essa senha está incorreta.",
    "account.samePassword": "Escolha uma senha nova diferente da atual.",
    "account.passwordRequired": "Digite sua senha.",
    "account.passwordPlaceholder": "Digite sua senha",
    "account.deleteAccount": "Excluir conta",
    "account.deleteHint": "Isso exclui permanentemente sua conta e seu histórico de foco no servidor. As tarefas e a fazenda neste dispositivo continuam.",
    "account.deleteAccountBtn": "Excluir minha conta",
    "account.deleteAccountBusy": "Excluindo…",
    "account.deleted": "Sua conta foi excluída.",
    "auth.tabsLabel": "Conta",
    "auth.signupTab": "Criar conta",
    "auth.loginTab": "Entrar",
    "auth.signupTitle": "Crie sua conta",
    "auth.loginTitle": "Bem-vindo de volta",
    "auth.signupCopy": "Crie uma conta grátis com um nome de usuário e uma senha. Sem e-mail.",
    "auth.loginCopy": "Entre com seu nome de usuário e senha para continuar.",
    "auth.usernameLabel": "Nome de usuário",
    "auth.usernamePlaceholder": "ex.: Perla",
    "auth.usernameHint": "De 2 a 16 caracteres. É o nome exibido no ranking.",
    "auth.passwordLabel": "Senha",
    "auth.passwordPlaceholder": "Pelo menos 6 caracteres",
    "auth.confirmPasswordLabel": "Confirmar senha",
    "auth.confirmPasswordPlaceholder": "Digite novamente",
    "auth.showPassword": "Mostrar",
    "auth.hidePassword": "Ocultar",
    "auth.passwordMismatch": "As duas senhas não coincidem.",
    "auth.signupBtn": "Criar conta",
    "auth.loginBtn": "Entrar",
    "auth.signingUp": "Criando conta…",
    "auth.loggingIn": "Entrando…",
    "auth.usernameInvalid": "Use de 2 a 16 letras ou números, sem links.",
    "auth.usernameBanned": "Esse nome contém uma palavra que não é permitida. Tente outro.",
    "auth.passwordTooShort": "A senha precisa ter pelo menos 6 caracteres.",
    "auth.usernameTaken": "Esse nome de usuário já está em uso. Tente outro.",
    "auth.badCredentials": "Nome de usuário ou senha incorretos.",
    "auth.sessionExpired": "Sua sessão expirou. Entre novamente.",
    "auth.offline": "Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.",
    "auth.serverError": "O servidor teve um problema. Tente novamente em instantes.",
    "auth.rateLimited": "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    "auth.dataNote": "Suas tarefas e fazenda neste dispositivo continuam iguais.",
    "offline.message": "Você está offline — o Lazy List continua funcionando. As sessões de foco serão sincronizadas quando você voltar a ficar online.",
    "menu.introTitle": "Vídeo de apresentação",
    "intro.replayHint": "Assista ao vídeo de apresentação de novo quando quiser.",
    "intro.replay": "Assistir ao vídeo de apresentação",
    "intro.kicker": "Bem-vindo",
    "intro.title": "Uma visão rápida do Lazy List",
    "intro.copy": "Assista a este vídeo curto até o fim para liberar sua fazenda e o timer de estudos.",
    "intro.videoLabel": "Vídeo de apresentação do Lazy List",
    "intro.fallback": "Seu navegador não consegue reproduzir este vídeo.",
    "intro.statusRequired": "Assista ao vídeo até o fim para continuar.",
    "intro.statusWatched": "Vídeo concluído — você pode continuar.",
    "intro.statusReplay": "Você já assistiu a este vídeo — feche quando quiser.",
    "intro.loading": "Carregando vídeo…",
    "intro.error": "Não foi possível carregar o vídeo. Verifique sua conexão e tente novamente.",
    "intro.retry": "Tentar novamente",
    "intro.continue": "Continuar",
    "intro.back": "Voltar ao app",
    "intro.hint": "Você só precisa assistir uma vez. Pode assistir de novo quando quiser no menu.",
  },
};

let currentLang = "en";

function t(key, vars = {}) {
  const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
  const translated = typeof dict[key] === "string" && dict[key] !== "" ? dict[key] : "";
  const english =
    typeof TRANSLATIONS.en[key] === "string" && TRANSLATIONS.en[key] !== ""
      ? TRANSLATIONS.en[key]
      : "";
  let text = translated || english || key;
  for (const name in vars) text = text.replaceAll(`{${name}}`, String(vars[name]));
  return text;
}

const STORAGE_KEY = "lazy-list-tasks";
const FARM_KEY = "lazy-list-farm";
const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // matches r="88" in the SVG ring

const SETTINGS_KEY = "lazy-list-settings";
const TIMER_KEY = "lazy-list-timer";
const AUTH_KEY = "lazy-list-auth";
const RETURNING_KEY = "lazy-list-returning"; // remembers this device has logged in before
const PENDING_KEY = "lazy-list-pending"; // unsent focus sessions, kept per username
const CLOCK_KEY = "lazy-list-clock-v1"; // high-water trusted clock for anti-cheat
const INTRO_SEEN_PREFIX = "lazy-list-intro-seen-v1:"; // one "watched" flag per account
const LEADERBOARD_API = "https://lazy-list-api.itismehamza65232.workers.dev";
const API_TIMEOUT_MS = 15000; // give up on a request after 15 seconds
const MAX_PENDING_PER_USER = 200; // queued focus sessions kept for one account
const DATA_VERSION_KEY = "lazy-list-data-version";
const DATA_VERSION = "3"; // bump this to wipe every visitor's old saved data once

// A fresh start: older farms, tasks and settings are removed the first time this
// version loads, so everyone sees the new garden cleanly. The version marker
// stops it from wiping again later.
(function wipeOutdatedData() {
  try {
    if (localStorage.getItem(DATA_VERSION_KEY) === DATA_VERSION) return;
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("lazy-list-")) localStorage.removeItem(key);
    });
    localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
  } catch {
    // ignore storage errors (the app still works for this session)
  }
})();

const TIMER_MODES = ["focus", "break"];
const THEME_MODES = ["auto", "day", "night"];
const LANGUAGES = ["en", "ar", "fr", "pt"];
// Date / clock locales per language. Arabic dates stay in Arabic while the
// clock uses Latin digits (ar-u-nu-latn) so the timer and sky stay easy to read.
const LOCALES = { en: "en-US", ar: "ar", fr: "fr-FR", pt: "pt-BR" };
const TIME_LOCALES = { en: "en-US", ar: "ar-u-nu-latn", fr: "fr-FR", pt: "pt-BR" };
const CHARACTERS = ["male", "female"];
const DEFAULT_CHARACTER = "male";
const DAY_START_HOUR = 6; // 06:00 local time = day starts (same rule in index.html)
const DAY_END_HOUR = 18; // 18:00 local time = sunset, night starts
const MIN_MINUTES = 1;
const MAX_MINUTES = 180;
const STREAK_UNLOCK_MINUTES = 60; // finish 1 hour of focus in total to turn the streak on

const SOUND_TRACKS = {
  rain: { key: "sound.rain", emoji: "🌧️", file: "sounds/rain.mp3?v=2" },
  ocean: { key: "sound.ocean", emoji: "🌊", file: "sounds/ocean.mp3" },
  fire: { key: "sound.fire", emoji: "🔥", file: "sounds/fire.mp3?v=2" },
  "8hz": { key: "sound.8hz", emoji: "🎧", file: "sounds/8hz.mp3" },
  night: { key: "sound.night", emoji: "🌙", file: "sounds/night.mp3" },
};

const INTRO_VIDEO_FILES = {
  en: "videos/intro-en.mp4",
  ar: "videos/intro-ar.mp4",
  fr: "videos/intro-fr.mp4",
  pt: "videos/intro-pt.mp4",
};
const INTRO_VIDEO_POSTERS = {
  en: "videos/intro-poster-en.jpg",
  ar: "videos/intro-poster-ar.jpg",
  fr: "videos/intro-poster-fr.jpg",
  pt: "videos/intro-poster-pt.jpg",
};

// ---- Trusted clock (anti-cheat for focus time, plants, streak and water) ----
// The device date is never trusted for rewards. While the page is open the
// clock advances with the monotonic performance timer, ignoring manual changes
// to the device clock. Every API reply carrying `serverTime` re-anchors it to
// the server. While offline (and after a reload), it resumes from the last
// saved high-water mark and only advances monotonically, so rolling the device
// date forward or backward never finishes timers or creates extra days.
const CLOCK_PERSIST_INTERVAL_MS = 5000;
const CLOCK_SYNC_INTERVAL_MS = 30 * 1000;

function monoNow() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function loadTrustedClock() {
  let saved = 0;
  try {
    const parsed = JSON.parse(localStorage.getItem(CLOCK_KEY) || "null");
    const value = parsed && Number(parsed.trusted);
    if (Number.isFinite(value) && value > 1e12) saved = value;
  } catch {
    // ignore broken storage
  }
  const base = saved > 0 ? saved : Date.now();
  return {
    base,
    highWater: base,
    lastMono: monoNow(),
    persistedAtMono: 0,
    verified: false,
  };
}

const trustedClock = loadTrustedClock();

function persistTrustedClock(force = false) {
  const mono = monoNow();
  if (!force && mono - trustedClock.persistedAtMono < CLOCK_PERSIST_INTERVAL_MS) return;
  trustedClock.persistedAtMono = mono;
  try {
    localStorage.setItem(
      CLOCK_KEY,
      JSON.stringify({ trusted: Math.round(trustedClock.base), verified: trustedClock.verified === true })
    );
  } catch {
    // ignore storage errors
  }
}

// Current trusted wall time in milliseconds (same epoch as Date.now()).
function trustedNow() {
  const mono = monoNow();
  let elapsed = mono - trustedClock.lastMono;
  if (!Number.isFinite(elapsed) || elapsed < 0) elapsed = 0;
  trustedClock.lastMono = mono;
  trustedClock.base = Math.max(trustedClock.highWater, trustedClock.base + elapsed);
  trustedClock.highWater = trustedClock.base;
  persistTrustedClock(false);
  return trustedClock.base;
}

// Anchor the clock to the server's time. Server time always wins, even if the
// device clock or a saved local value was moved forward or backward.
function applyServerTime(serverTime, halfRttMs = 0) {
  const reported = Number(serverTime);
  if (!Number.isFinite(reported) || reported < 1e12) return false;
  const lag = Number.isFinite(halfRttMs) ? Math.min(5000, Math.max(0, halfRttMs)) : 0;
  const target = Math.round(reported + lag);
  trustedClock.base = target;
  trustedClock.highWater = target;
  trustedClock.lastMono = monoNow();
  trustedClock.verified = true;
  persistTrustedClock(true);
  // A server sync may reveal that a running timer finished while the tab was
  // asleep or closed; let the normal tick finish it immediately.
  if (timerId) timerTick();
  return true;
}

function introSeenKey(username) {
  return INTRO_SEEN_PREFIX + String(username || "").trim().toLowerCase();
}

function hasSeenIntroVideo(username = auth.username) {
  const name = String(username || "").trim();
  if (!name) return false;
  try {
    return localStorage.getItem(introSeenKey(name)) === "1";
  } catch {
    return false;
  }
}

function markIntroVideoSeen(username = auth.username) {
  const name = String(username || "").trim();
  if (!name) return;
  try {
    localStorage.setItem(introSeenKey(name), "1");
  } catch {
    // ignore storage errors
  }
}

function needsIntroVideo() {
  return isLoggedIn() && !hasSeenIntroVideo(auth.username);
}

// ---- Plants and fruits ----
// Finishing a focus timer grows one of three plants, chosen by the focus length:
//   10-19 min -> apple plant, 20-39 min -> banana plant, 40+ min -> orange plant.
//   Focus sessions under 10 min do not grow any plant (they still add focus time).
// Each finished focus session upgrades that plant by 1. The plant has 3 visible
// growth levels (sprout, growing, almost ripe) and at 10/10 it turns into its
// fruit, which is kept forever in the farm basket. The plant then starts over.
const PLANT_TYPES = ["apple", "banana", "orange"];
const PLANT_MAX_UPGRADES = 10;
const APPLE_MIN_MINUTES = 10; // apple needs 10-19 min of focus; under 10 grows no plant

// Hand-drawn SVG plant art. Stage 0 = bare soil (the seed hole is drawn by CSS),
// 1 = sprout, 2 = young plant, 3 = full mature plant without any fruit,
// 4 = ripe with big fruit (only shown at the harvest moment).
function svgWrap(viewBox, body, className = "") {
  return `<svg${className ? ` class="${className}"` : ""} viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
}

function plantArt(type, stage) {
  if (stage === 1) {
    if (type === "banana") {
      return `
        <path d="M60 112 C61 98 59 86 60 72" fill="none" stroke="#6aa64c" stroke-width="5" stroke-linecap="round"/>
        <path d="M60 94 C44 96 28 86 20 66 C40 64 55 76 60 94 Z" fill="#55b153"/>
        <path d="M60 88 C42 84 32 74 26 64 C42 66 54 74 60 88 Z" fill="#86d675" opacity=".55"/>
        <path d="M60 88 C76 90 92 80 100 60 C80 58 65 70 60 88 Z" fill="#4ca347"/>
        <path d="M60 80 C58 64 58 48 62 34 C72 48 72 66 60 80 Z" fill="#74c965"/>
        <path d="M62 78 C64 64 64 52 62 40" fill="none" stroke="#a7e490" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
    }
    if (type === "orange") {
      return `
        <path d="M60 112 C60 100 59 90 60 78" fill="none" stroke="#4f8f3d" stroke-width="5" stroke-linecap="round"/>
        <path d="M60 91 C48 94 34 88 28 72 C44 68 56 78 60 91 Z" fill="#2f8f4e"/>
        <path d="M60 85 C46 80 38 70 35 59 C49 61 58 70 60 85 Z" fill="#49ab62"/>
        <path d="M60 94 C73 95 87 87 93 70 C76 68 62 79 60 94 Z" fill="#277a43"/>
        <path d="M60 86 C71 82 79 75 83 67 C71 68 62 75 60 86 Z" fill="#5cc077" opacity=".55"/>
        <path d="M46 79 C50 75 55 75 58 79" fill="none" stroke="#9ee3ad" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
    }
    return `
      <path d="M60 112 C61 100 59 90 59 78" fill="none" stroke="#5d9c3c" stroke-width="5" stroke-linecap="round"/>
      <path d="M59 90 C46 92 32 84 27 68 C44 66 57 75 59 90 Z" fill="#54b34b"/>
      <path d="M59 84 C44 82 36 74 31 65 C45 65 55 72 59 84 Z" fill="#79cf68" opacity=".55"/>
      <path d="M59 95 C72 96 86 88 91 72 C74 70 61 79 59 95 Z" fill="#3f9b45"/>
      <path d="M59 88 C72 85 80 78 85 69 C72 69 62 76 59 88 Z" fill="#70c762" opacity=".5"/>`;
  }

  if (stage === 2) {
    if (type === "banana") {
      return `
        <path d="M55 112 C57 98 56 86 59 74 L64 74 C65 86 64 98 65 112 Z" fill="#77a84a"/>
        <path d="M58 111 C59 98 59 88 60 76 L62 76 C63 88 63 98 62 111 Z" fill="#9cc96b" opacity=".7"/>
        <path d="M60 80 C42 82 24 70 16 48 C38 46 56 58 60 80 Z" fill="#52b14c"/>
        <path d="M60 72 C44 66 32 52 28 32 C46 38 58 52 60 72 Z" fill="#6dc75f"/>
        <path d="M61 78 C80 80 97 66 104 44 C82 44 65 56 61 78 Z" fill="#48a344"/>
        <path d="M61 70 C78 64 90 50 94 30 C76 36 64 50 61 70 Z" fill="#63bd56"/>
        <path d="M60 78 L16 48 M60 72 L30 36 M61 78 L102 46 M61 70 L92 34" fill="none" stroke="#2f7a3b" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`;
    }
    const trunk = `
        <path d="M55 112 C56 100 54 90 53 76 L67 76 C66 90 64 100 65 112 Z" fill="#82552f"/>
        <path d="M58 111 C59 98 58 88 58 78 L62 78 C62 90 63 100 62 111 Z" fill="#a47242" opacity=".7"/>`;
    if (type === "orange") {
      return trunk + `
        <ellipse cx="60" cy="58" rx="27" ry="25" fill="#237a43"/>
        <circle cx="40" cy="64" r="16" fill="#2f9554"/>
        <circle cx="80" cy="64" r="16" fill="#1f6d3c"/>
        <circle cx="60" cy="40" r="17" fill="#3aa85f"/>
        <ellipse cx="50" cy="52" rx="12" ry="10" fill="#55bd77" opacity=".5"/>
        <circle cx="72" cy="48" r="8" fill="#48b06c" opacity=".5"/>`;
    }
    return trunk + `
        <circle cx="60" cy="58" r="25" fill="#3f9c46"/>
        <circle cx="42" cy="64" r="17" fill="#52b653"/>
        <circle cx="78" cy="64" r="17" fill="#37903f"/>
        <circle cx="60" cy="42" r="17" fill="#66c65e"/>
        <circle cx="50" cy="52" r="12" fill="#74d06a" opacity=".55"/>
        <circle cx="72" cy="48" r="9" fill="#58bd55" opacity=".6"/>`;
  }

  if (stage === 3 || stage === 4) {
    const ripe = stage === 4;
    const glow = ripe ? `<circle cx="60" cy="58" r="56" fill="#ffe27a" opacity=".2"/>` : "";

    if (type === "banana") {
      const bananaPlant = `
        <path d="M53 112 C56 96 55 76 58 56 L64 56 C66 76 65 96 68 112 Z" fill="#7aa848"/>
        <path d="M57 110 C59 94 59 78 60 60 L62 60 C62 78 63 94 64 110 Z" fill="#a4cf72" opacity=".7"/>
        <path d="M60 74 C38 80 16 70 4 44 C28 42 52 52 60 74 Z" fill="#4ba847"/>
        <path d="M60 62 C42 54 24 36 18 12 C42 20 58 38 60 62 Z" fill="#66bf58"/>
        <path d="M62 74 C86 80 108 68 118 42 C94 42 70 52 62 74 Z" fill="#459f42"/>
        <path d="M62 60 C80 52 98 34 104 10 C80 20 64 38 62 60 Z" fill="#5eb652"/>
        <path d="M61 56 C54 42 52 24 60 4 C68 24 66 42 61 56 Z" fill="#7fd06c"/>
        <path d="M60 74 L4 44 M60 62 L18 12 M62 74 L118 42 M62 60 L104 10 M61 56 L60 4" fill="none" stroke="#2b723b" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>
        <path d="M61 58 C55 64 54 74 60 84 C66 74 66 64 61 58 Z" fill="#8e4a7c"/>
        <path d="M61 60 C58 66 58 72 60 78" fill="none" stroke="#c17bb0" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
      if (!ripe) return bananaPlant;
      const bunch = `
        <g fill="none" stroke-linecap="round">
          <path d="M50 58 Q48 82 78 82" stroke="#a87800" stroke-width="12"/>
          <path d="M50 58 Q48 82 78 82" stroke="#ffd83d" stroke-width="9"/>
          <path d="M62 60 Q64 84 92 80" stroke="#a87800" stroke-width="12"/>
          <path d="M62 60 Q64 84 92 80" stroke="#ffe45c" stroke-width="9"/>
          <path d="M40 62 Q36 80 64 90" stroke="#a87800" stroke-width="12"/>
          <path d="M40 62 Q36 80 64 90" stroke="#ffd233" stroke-width="9"/>
        </g>
        <path d="M46 55 C54 54 66 56 74 60" fill="none" stroke="#6d4c1e" stroke-width="5" stroke-linecap="round"/>`;
      return glow + bananaPlant + bunch;
    }

    const trunk = `
        <path d="M51 112 C54 100 54 88 52 74 L68 74 C66 88 66 100 69 112 Z" fill="#7c4f2a"/>
        <path d="M56 111 C57 98 57 88 57 78 L61 78 C61 90 63 100 62 111 Z" fill="#9e6c3e" opacity=".7"/>
        <path d="M55 86 C46 82 38 76 32 68" fill="none" stroke="#7c4f2a" stroke-width="6" stroke-linecap="round"/>
        <path d="M65 84 C74 80 82 74 88 66" fill="none" stroke="#7c4f2a" stroke-width="6" stroke-linecap="round"/>`;
    const isOrange = type === "orange";
    const canopy = isOrange
      ? `
        <circle cx="60" cy="52" r="31" fill="#1f7640"/>
        <circle cx="32" cy="62" r="20" fill="#2b8e4f"/>
        <circle cx="88" cy="62" r="20" fill="#1b6a3a"/>
        <circle cx="42" cy="37" r="21" fill="#35a15b"/>
        <circle cx="78" cy="37" r="21" fill="#28874b"/>
        <circle cx="60" cy="70" r="22" fill="#257f46"/>
        <ellipse cx="48" cy="44" rx="14" ry="11" fill="#5cbd7b" opacity=".5"/>
        <circle cx="72" cy="56" r="9" fill="#4ab06b" opacity=".45"/>
        <circle cx="36" cy="46" r="2" fill="#fff8e6"/>
        <circle cx="50" cy="31" r="2" fill="#fff8e6"/>
        <circle cx="66" cy="34" r="1.8" fill="#fff8e6"/>
        <circle cx="84" cy="48" r="2" fill="#fff8e6"/>
        <circle cx="44" cy="60" r="1.8" fill="#fff8e6"/>
        <circle cx="72" cy="68" r="2" fill="#fff8e6"/>
        <circle cx="57" cy="46" r="1.8" fill="#fff8e6"/>`
      : `
        <circle cx="60" cy="54" r="32" fill="#3b9a43"/>
        <circle cx="32" cy="62" r="20" fill="#4eb454"/>
        <circle cx="88" cy="62" r="20" fill="#348c3d"/>
        <circle cx="42" cy="38" r="21" fill="#5bc25c"/>
        <circle cx="78" cy="38" r="21" fill="#47ad4e"/>
        <circle cx="60" cy="72" r="22" fill="#43a64a"/>
        <circle cx="50" cy="46" r="12" fill="#79d370" opacity=".6"/>
        <circle cx="72" cy="58" r="10" fill="#63c35f" opacity=".55"/>
        <circle cx="38" cy="42" r="2" fill="#fff7e0"/>
        <circle cx="52" cy="31" r="2" fill="#ffe6ea"/>
        <circle cx="66" cy="34" r="1.8" fill="#fff7e0"/>
        <circle cx="82" cy="46" r="2" fill="#ffe6ea"/>
        <circle cx="46" cy="58" r="1.8" fill="#fff7e0"/>
        <circle cx="70" cy="64" r="2" fill="#ffe6ea"/>`;
    if (!ripe) return trunk + canopy;

    const fruit = isOrange
      ? `<g>
          <circle cx="40" cy="50" r="9" fill="#f28c1f"/><circle cx="37.6" cy="47.4" r="2.8" fill="#ffc56b"/>
          <circle cx="60" cy="39" r="9" fill="#f59a23"/><circle cx="57.6" cy="36.4" r="2.8" fill="#ffc56b"/>
          <circle cx="79" cy="49" r="9" fill="#f28c1f"/><circle cx="76.6" cy="46.4" r="2.8" fill="#ffc56b"/>
          <circle cx="36" cy="66" r="9" fill="#f59a23"/><circle cx="33.6" cy="63.4" r="2.8" fill="#ffc56b"/>
          <circle cx="58" cy="67" r="9" fill="#f28c1f"/><circle cx="55.6" cy="64.4" r="2.8" fill="#ffc56b"/>
          <circle cx="80" cy="66" r="9" fill="#f59a23"/><circle cx="77.6" cy="63.4" r="2.8" fill="#ffc56b"/>
          <path d="M60 32 C62 28 66 27 69 28 C67 32 63 33 60 32 Z" fill="#3f9c43"/>
        </g>`
      : `<g>
          <circle cx="40" cy="50" r="9" fill="#e2463f"/><circle cx="37.6" cy="47.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="60" cy="39" r="9" fill="#ea524a"/><circle cx="57.6" cy="36.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="79" cy="49" r="9" fill="#e2463f"/><circle cx="76.6" cy="46.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="36" cy="66" r="9" fill="#ea524a"/><circle cx="33.6" cy="63.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="58" cy="67" r="9" fill="#e2463f"/><circle cx="55.6" cy="64.4" r="2.8" fill="#ff9a8c"/>
          <circle cx="80" cy="66" r="9" fill="#ea524a"/><circle cx="77.6" cy="63.4" r="2.8" fill="#ff9a8c"/>
          <path d="M60 32 C62 28 66 27 69 28 C67 32 63 33 60 32 Z" fill="#3f9c43"/>
        </g>`;
    return glow + trunk + canopy + fruit;
  }

  return "";
}

function plantSvg(type, stage) {
  const art = plantArt(type, stage);
  return art ? svgWrap("0 0 120 120", art) : "";
}

function soilSvg() {
  return svgWrap(
    "0 0 32 24",
    `<ellipse cx="16" cy="15" rx="13" ry="7" fill="#c9a678"/><ellipse cx="16" cy="13" rx="11" ry="5.5" fill="#e0bf92"/><ellipse cx="16" cy="13" rx="2.8" ry="1.3" fill="#8a6839"/>`
  );
}

// Fruit icons for the basket (drawn, not emoji, so they stay crisp and match the garden).
function fruitSvg(type) {
  if (type === "banana") {
    return svgWrap(
      "0 0 32 32",
      `<path d="M6 8 C6 19 13 26 26 24 C21 21 15 16 13 8 C11 6 7 6 6 8 Z" fill="#ffd43b"/>
       <path d="M9 10 C12 18 17 21 24 22" fill="none" stroke="#dfa400" stroke-width="1.8" stroke-linecap="round"/>
       <path d="M6 8 C7 6 10 6 12 8 L11 10 C9 9 7 9 6 8 Z" fill="#8a5a2b"/>`
    );
  }
  if (type === "orange") {
    return svgWrap(
      "0 0 32 32",
      `<circle cx="16" cy="19" r="11" fill="#f59a23"/>
       <path d="M9 15 C11 11 15 10 19 11" fill="none" stroke="#ffc56b" stroke-width="2.4" stroke-linecap="round"/>
       <path d="M16 8 C19 4 24 4 26 6 C23 9 19 9 16 8 Z" fill="#3fa34d"/>
       <circle cx="16" cy="8" r="1.5" fill="#7a4a21"/>`
    );
  }
  return svgWrap(
    "0 0 32 32",
    `<path d="M16 10 C10 6 4 10 4 17 C4 25 10 30 16 28 C22 30 28 25 28 17 C28 10 22 6 16 10 Z" fill="#e8504a"/>
     <path d="M8 13 C10 10 14 10 16 12" fill="none" stroke="#ff9b86" stroke-width="2" stroke-linecap="round"/>
     <path d="M16 10 C16 7 17 5 20 4" fill="none" stroke="#7a4a21" stroke-width="2.4" stroke-linecap="round"/>
     <path d="M18 6 C21 3 25 4 26 5 C24 8 20 8 18 6 Z" fill="#4caf50"/>`
  );
}

// Fill small plant icons used in the onboarding guide (static HTML placeholders).
function paintGuideIcons() {
  document.querySelectorAll("[data-plant-icon]").forEach((el) => {
    const type = el.dataset.plantIcon;
    const stage = Number(el.dataset.plantStage) || 3;
    if (!PLANT_TYPES.includes(type)) return;
    el.innerHTML = plantSvg(type, stage);
  });
}

// ---- Characters ----
// Two hand-drawn farm companions: Milo (male) and Perla (female). The chosen
// character lives in `farm.character` and appears in the farm scene, the farm
// header switch and the first onboarding step. Art uses the same flat vector
// style as the plants, so it stays crisp on every screen and in the dark theme.
function characterSvg(type) {
  const shadow = `<ellipse cx="60" cy="131" rx="30" ry="6.5" fill="#203c1c" opacity=".22"/>`;

  if (type === "female") {
    const art = `
      <path d="M33 50 C29 24 44 13 60 13 C77 13 92 25 88 50 L92 86 C89 95 79 95 77 85 L43 85 C41 95 31 95 28 86 Z" fill="#4a2d5c"/>
      <rect x="49" y="104" width="9" height="21" rx="4.5" fill="#f6c49a"/>
      <rect x="62" y="104" width="9" height="21" rx="4.5" fill="#f6c49a"/>
      <rect x="45" y="121" width="16" height="9" rx="4.5" fill="#7c4a2d"/>
      <rect x="59" y="121" width="16" height="9" rx="4.5" fill="#7c4a2d"/>
      <path d="M46 72 Q60 65 74 72 L86 114 Q60 122 34 114 Z" fill="#3d9c8a"/>
      <path d="M50 71 Q60 83 70 71 L75 73 Q60 90 45 73 Z" fill="#fff8ec"/>
      <rect x="43" y="89" width="34" height="6" rx="3" fill="#ffd166"/>
      <path d="M60 97 V86" fill="none" stroke="#3f8f46" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M60 92 Q51 91 47 82 Q57 82 60 92 Z" fill="#5cc06a"/>
      <path d="M60 89 Q69 88 73 79 Q63 80 60 89 Z" fill="#74cf7c"/>
      <rect x="44" y="96" width="32" height="7" rx="3.5" fill="#dd8f5c"/>
      <path d="M47 103 H73 L69 116 Q60 120 51 116 Z" fill="#c97b4a"/>
      <path d="M46 77 Q36 88 43 97" fill="none" stroke="#3d9c8a" stroke-width="10" stroke-linecap="round"/>
      <path d="M74 77 Q84 88 77 97" fill="none" stroke="#3d9c8a" stroke-width="10" stroke-linecap="round"/>
      <circle cx="44" cy="98" r="5.4" fill="#f6c49a"/>
      <circle cx="76" cy="98" r="5.4" fill="#f6c49a"/>
      <rect x="55" y="62" width="10" height="11" rx="4.5" fill="#e8ad7d"/>
      <circle cx="36" cy="50" r="4.5" fill="#f6c49a"/>
      <circle cx="84" cy="50" r="4.5" fill="#f6c49a"/>
      <circle cx="60" cy="48" r="24" fill="#f6c49a"/>
      <path d="M35 48 C33 24 46 15 62 16 C79 17 88 29 85 48 C82 38 77 32 70 30 C64 38 52 40 42 36 C39 39 37 43 35 48 Z" fill="#4a2d5c"/>
      <path d="M35 44 Q30 62 36 78 Q40 66 40 52 Z" fill="#4a2d5c"/>
      <path d="M85 44 Q90 62 84 78 Q80 66 80 52 Z" fill="#4a2d5c"/>
      <g transform="translate(78 27)">
        <circle cx="0" cy="-4.2" r="3.1" fill="#ffd166"/><circle cx="4" cy="-1.3" r="3.1" fill="#ffd166"/>
        <circle cx="2.5" cy="3.4" r="3.1" fill="#ffd166"/><circle cx="-2.5" cy="3.4" r="3.1" fill="#ffd166"/>
        <circle cx="-4" cy="-1.3" r="3.1" fill="#ffd166"/><circle cx="0" cy="0" r="2.1" fill="#fff3c4"/>
      </g>
      <circle cx="51" cy="50" r="2.9" fill="#2b2430"/>
      <circle cx="69" cy="50" r="2.9" fill="#2b2430"/>
      <circle cx="50.1" cy="49.1" r="0.95" fill="#fff"/>
      <circle cx="68.1" cy="49.1" r="0.95" fill="#fff"/>
      <path d="M46 48 L43 46.8 M46 51.2 L43 52 M74 48 L77 46.8 M74 51.2 L77 52" fill="none" stroke="#2b2430" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M54 59 Q60 64.5 66 59" fill="none" stroke="#8a4b32" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="44" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>
      <ellipse cx="76" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>`;
    return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
  }

  const art = `
    <rect x="46" y="100" width="12" height="27" rx="5.5" fill="#2f6f6a"/>
    <rect x="62" y="100" width="12" height="27" rx="5.5" fill="#2f6f6a"/>
    <rect x="43" y="121" width="17" height="9" rx="4.5" fill="#7c4a2d"/>
    <rect x="60" y="121" width="17" height="9" rx="4.5" fill="#7c4a2d"/>
    <ellipse cx="60" cy="72" rx="18" ry="6.5" fill="#d98a26"/>
    <path d="M44 72 Q60 63 76 72 L82 104 Q60 112 38 104 Z" fill="#f0a43a"/>
    <path d="M48 95 Q60 100 72 95 L70 104 Q60 107 50 104 Z" fill="#d98a26" opacity=".8"/>
    <path d="M60 76 V100" fill="none" stroke="#c47a1c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M44 76 Q34 88 35 100" fill="none" stroke="#f0a43a" stroke-width="11" stroke-linecap="round"/>
    <path d="M76 76 Q86 88 86 100" fill="none" stroke="#f0a43a" stroke-width="11" stroke-linecap="round"/>
    <circle cx="35" cy="103" r="5.4" fill="#f4bf93"/>
    <g transform="rotate(-8 86 106)">
      <rect x="78" y="95" width="17" height="23" rx="3" fill="#3f9e8e"/>
      <rect x="78" y="95" width="17" height="23" rx="3" fill="none" stroke="#2a7367" stroke-width="1.5"/>
      <path d="M81 100 H92 M81 104 H89" stroke="#fff8ec" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
    </g>
    <circle cx="86" cy="104" r="5.4" fill="#f4bf93"/>
    <rect x="55" y="62" width="10" height="11" rx="4.5" fill="#e8ad7d"/>
    <circle cx="36" cy="50" r="4.5" fill="#f6c49a"/>
    <circle cx="84" cy="50" r="4.5" fill="#f6c49a"/>
    <circle cx="60" cy="48" r="24" fill="#f6c49a"/>
    <path d="M35 47 C33 24 47 15 62 16 C78 17 87 29 85 47 C82 38 77 33 71 31 C62 39 47 39 41 35 C39 38 37 42 35 47 Z" fill="#3a2c2c"/>
    <path d="M62 17 Q67 10 75 13 Q70 17 69 22 Z" fill="#3a2c2c"/>
    <circle cx="51" cy="50" r="2.8" fill="#2b2430"/>
    <circle cx="69" cy="50" r="2.8" fill="#2b2430"/>
    <circle cx="50.1" cy="49.1" r="0.9" fill="#fff"/>
    <circle cx="68.1" cy="49.1" r="0.9" fill="#fff"/>
    <path d="M46 45.5 Q50 43.8 54 45.5 M66 45.5 Q70 43.8 74 45.5" fill="none" stroke="#3a2c2c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M53 59 Q60 65 67 59" fill="none" stroke="#8a4b32" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="44" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>
    <ellipse cx="76" cy="57" rx="4" ry="2.4" fill="#f2907c" opacity=".5"/>`;
  return svgWrap("0 0 120 140", `${shadow}<g class="character-body">${art}</g>`, "character-svg");
}

function paintCharacterArt() {
  document.querySelectorAll("[data-character-art]").forEach((el) => {
    const type = el.dataset.characterArt;
    if (CHARACTERS.includes(type)) el.innerHTML = characterSvg(type);
  });
}

function plantTypeForMinutes(minutes) {
  const n = Number(minutes);
  if (!Number.isFinite(n) || n < APPLE_MIN_MINUTES) return null;
  if (n < 20) return "apple";
  if (n < 40) return "banana";
  return "orange";
}

function plantLevelFor(upgrades) {
  if (upgrades >= 7) return 3;
  if (upgrades >= 4) return 2;
  if (upgrades >= 1) return 1;
  return 0;
}

function freshCounts() {
  return { apple: 0, banana: 0, orange: 0 };
}

// ---- DOM references ----
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const dueInput = document.getElementById("due-input");
const list = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");
const countEl = document.getElementById("task-count");
const clearBtn = document.getElementById("clear-completed");
const taskError = document.getElementById("task-error");
const topicButtons = document.querySelectorAll(".topic");
const todayTabs = document.getElementById("today-tabs");
const todayTabButtons = document.querySelectorAll(".today-tab");
const tabCountEls = document.querySelectorAll("[data-tab-count]");

const farmTitleEl = document.getElementById("farm-title");
const farmPlotsEl = document.getElementById("farm-plots");
const farmGardenEl = document.getElementById("farm-garden");
const farmWaterBtn = document.getElementById("farm-water");
const waterStatusEl = document.getElementById("water-status");
const farmScene = document.getElementById("farm-scene");
const farmSun = document.getElementById("farm-sun");
const farmMoon = document.getElementById("farm-moon");
const farmGlow = document.getElementById("farm-glow");
const farmCountEl = document.getElementById("farm-count");
const farmNextEl = document.getElementById("farm-next");
const plantCardsEl = document.getElementById("plant-cards");
const fruitBasketEl = document.getElementById("fruit-basket");
const soundToggle = document.getElementById("sound-toggle");
const songBtns = document.querySelectorAll(".song-btn");
const songsHint = document.getElementById("songs-hint");

const onboardingEl = document.getElementById("onboarding");
const onboardingSteps = document.querySelectorAll(".onboarding-step");
const farmNameForm = document.getElementById("farm-name-form");
const farmNameInput = document.getElementById("farm-name-input");
const soundChoiceBtns = document.querySelectorAll(".sound-choice");
const soundContinueBtn = document.getElementById("sound-continue");
const introFarmName = document.getElementById("intro-farm-name");
const introDoneBtn = document.getElementById("intro-done");

const timerPanel = document.getElementById("timer-panel");
const timerDisplay = document.getElementById("timer-display");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");
const timerProgress = document.getElementById("timer-progress");
const timerModeLabel = document.getElementById("timer-mode-label");
const modeButtons = document.querySelectorAll(".mode-btn");
const focusModeBtn = document.getElementById("focus-mode-btn");
const breakModeBtn = document.getElementById("break-mode-btn");
const focusMinutesInput = document.getElementById("focus-minutes");
const breakMinutesInput = document.getElementById("break-minutes");

const topbarEl = document.querySelector(".topbar");
const mainEl = document.querySelector("main.layout");
const offlineBanner = document.getElementById("offline-banner");
const timerNotice = document.getElementById("timer-notice");
const timerNoticeIcon = document.getElementById("timer-notice-icon");
const timerNoticeTitle = document.getElementById("timer-notice-title");
const timerNoticeText = document.getElementById("timer-notice-text");
const timerNoticeFarm = document.getElementById("timer-notice-farm");
const timerNoticeClose = document.getElementById("timer-notice-close");

const streakCard = document.getElementById("streak-card");
const streakValue = document.getElementById("streak-value");
const streakHint = document.getElementById("streak-hint");
const streakBestEl = document.getElementById("streak-best");
const streakProgress = document.getElementById("streak-progress");
const streakProgressFill = document.getElementById("streak-progress-fill");

const themeButtons = document.querySelectorAll(".theme-btn");
const skyStatus = document.getElementById("sky-status");
const skyIcon = document.getElementById("sky-icon");
const skyLabel = document.getElementById("sky-label");
const skyClock = document.getElementById("sky-clock");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

const langButtons = document.querySelectorAll(".lang-btn");
const languageGate = document.getElementById("language-gate");
const gateButtons = document.querySelectorAll("[data-gate-lang]");
const characterChoiceBtns = document.querySelectorAll("[data-character-choice]");
const companionEl = document.getElementById("farm-companion");
const companionArtEl = document.getElementById("companion-art");
const companionBubbleEl = document.getElementById("companion-bubble");

const appMenu = document.getElementById("app-menu");
const menuOpenBtn = document.getElementById("menu-open");
const menuCloseBtn = document.getElementById("menu-close");
const resetDataBtn = document.getElementById("reset-data");

const boardTabs = document.querySelectorAll(".board-tab");
const boardListEl = document.getElementById("board-list");
const boardMeEl = document.getElementById("board-me");
const accountNameEl = document.getElementById("account-name");
const authLogoutBtn = document.getElementById("auth-logout");
const authLogoutOthersBtn = document.getElementById("auth-logout-others");
const accountMessageEl = document.getElementById("account-message");
const changePasswordPanel = document.getElementById("change-password-panel");
const changePasswordForm = document.getElementById("change-password-form");
const currentPasswordInput = document.getElementById("current-password");
const newPasswordInput = document.getElementById("new-password");
const confirmNewPasswordInput = document.getElementById("confirm-new-password");
const changePasswordMessageEl = document.getElementById("change-password-message");
const changePasswordSubmitBtn = document.getElementById("change-password-submit");
const deleteAccountPanel = document.getElementById("delete-account-panel");
const deleteAccountForm = document.getElementById("delete-account-form");
const deleteAccountPasswordInput = document.getElementById("delete-account-password");
const deleteAccountMessageEl = document.getElementById("delete-account-message");
const deleteAccountSubmitBtn = document.getElementById("delete-account-submit");
const authGate = document.getElementById("auth-gate");
const authTitleEl = document.getElementById("auth-title");
const authCopyEl = document.getElementById("auth-copy");
const authTabs = document.querySelectorAll(".auth-tab");
const authForm = document.getElementById("auth-form");
const authUsernameInput = document.getElementById("auth-username");
const authPasswordInput = document.getElementById("auth-password");
const authConfirmField = document.getElementById("auth-confirm-field");
const authConfirmInput = document.getElementById("auth-confirm");
const authPasswordToggle = document.getElementById("auth-password-toggle");
const authErrorEl = document.getElementById("auth-error");
const authNoticeEl = document.getElementById("auth-notice");
const authSubmitBtn = document.getElementById("auth-submit");
const introVideoGate = document.getElementById("intro-video-gate");
const introVideoEl = document.getElementById("intro-video");
const introVideoStatusEl = document.getElementById("intro-video-status");
const introVideoErrorEl = document.getElementById("intro-video-error");
const introVideoRetryBtn = document.getElementById("intro-video-retry");
const introVideoContinueBtn = document.getElementById("intro-video-continue");
const introReplayBtn = document.getElementById("intro-replay-btn");

// ---- State ----
// Each task looks like:
// { id: "abc123", text: "Buy milk", done: false, due: "2026-12-31" | null, created: "2026-12-29" }
// `created` is the day the task was added: an unfinished today-task rolls into
// Delayed the next day, and `due` is only set for tasks added in Upcoming.
let tasks = loadTasks();
let currentTopic = "today"; // "today" | "upcoming" | "delayed"
let todayFilter = "active"; // "active" | "done" (the two sub-topics inside Today)
let taskErrorKey = null; // translation key of the visible form error, or null
let lastRenderedDay = null; // lets the 10s refresh move tasks when the day changes
let editingId = null; // id of the task being edited right now, or null
let editBlurTimer = null; // deferred save after the edit field loses focus
let farm = loadFarm(); // { name, sound, soundOn, character, onboarded, plants, fruits, streak, wateredOn }
let settings = loadSettings(); // { themeMode: "auto" | "day" | "night", focus, break }

let timerMode = "focus"; // "focus" | "break"
let remainingSeconds = getTimerMinutes("focus") * 60;
let timerId = null;
let timerEndAt = null; // real timestamp (ms) when the running timer reaches 0
let focusSessionMinutes = null; // planned minutes of the current focus session (null outside focus)
let noticeFinishedMode = null; // "focus" | "break" while the finish notice is visible
let noticeHarvest = null; // { type, harvested, upgrades } for the farm line in the notice
let noticeTimeoutId = null;
let menuResetArmed = false; // first click on "Reset everything" only arms the button
let menuResetTimer = null;

let auth = loadAuth(); // { token, username } for the required account
let authMode = defaultAuthMode(); // "signup" | "login"
let authBusy = false; // true while a signup/login request is on its way
let authErrorKey = ""; // translation key shown on the account gate
let authNoticeKey = ""; // status line shown on the account gate (e.g. account deleted)
let authPasswordVisible = false; // true while the password fields show plain text
let authRequestId = 0; // ignores replies from an older login / before a reset
let accountBusy = ""; // "logoutAll" | "changePassword" | "deleteAccount" while a request runs
let accountMessage = null; // { key, error } under the account buttons
let changePasswordMessage = null; // { key, error } inside the change-password form
let deleteAccountMessage = null; // { key, error } inside the delete-account form
let boardRange = "week"; // "week" | "all"
let boardState = "idle"; // "idle" | "loading" | "loaded" | "error"
let boardErrorKey = "leaderboard.error"; // which error text to show in the "error" state
let boardData = null;
let boardRequestId = 0; // ignores replies from an older request / before a reset
let pendingFlush = null; // promise while queued sessions are being sent
let pendingSessions = auth.token ? loadPendingSessions(auth.username) : []; // unsent focus sessions for the logged-in account
let editDeletePointer = false; // pointer is pressing the delete button while editing
let lastOverlayRoot = null; // lets us move focus when a dialog/gate opens
let introReplay = false; // true while replaying from the menu after watching
let introEnded = false; // true after the current video reached its end
let introLoaded = false; // true once the current video has metadata
let introError = false; // true when the current video failed to load
let introSourceLang = ""; // language of the video src currently loaded

// ---- Settings (theme choice + timer minutes) ----
// Saved separately from the farm so both stay simple to read in localStorage.

function clampSettingMinutes(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, n));
}

function loadSettings() {
  // lang is null until the visitor picks one in the language gate
  const defaults = { themeMode: "auto", focus: 25, break: 5, lang: null };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      themeMode: THEME_MODES.includes(parsed.themeMode) ? parsed.themeMode : defaults.themeMode,
      focus: clampSettingMinutes(parsed.focus, defaults.focus),
      break: clampSettingMinutes(parsed.break, defaults.break),
      lang: LANGUAGES.includes(parsed.lang) ? parsed.lang : null,
    };
  } catch {
    return defaults;
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function getTimerMinutes(mode) {
  return mode === "focus" ? settings.focus : settings.break;
}

// ---- Persistence: tasks ----

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const today = todayString();
    const isDateKey = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
    let changed = false;
    const loaded = parsed
      .filter((task) => task && typeof task === "object")
      .map((task) => {
        const due = isDateKey(task.due) ? task.due : null;
        // Older saved tasks have no `created`; treat them as today's so they
        // are not pulled into Delayed until a full unfinished day has passed.
        const created = isDateKey(task.created) ? task.created : due || today;
        if (task.due === due && task.created === created) return task;
        changed = true;
        return { ...task, due, created };
      });
    if (changed) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      } catch {
        // Saving the migration is best-effort; the tasks still work in memory.
      }
    }
    return loaded;
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Storage can be blocked (e.g. private mode) — the app still works for this session.
  }
}

// ---- Actions: tasks ----

function addTask(text, due = null) {
  tasks.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    done: false,
    due, // "YYYY-MM-DD" for upcoming tasks, or null
    created: todayString(), // the day this task was added
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  if (task.done) {
    // Tasks only give a happy chime; the garden grows from focus sessions.
    playCheckSound();
  }
  render();
}

function cancelPendingEditBlur() {
  if (editBlurTimer) {
    clearTimeout(editBlurTimer);
    editBlurTimer = null;
  }
}

function deleteTask(id) {
  cancelPendingEditBlur();
  tasks = tasks.filter((t) => t.id !== id);
  if (editingId === id) editingId = null;
  saveTasks();
  render();
}

function startEdit(id) {
  cancelPendingEditBlur();
  editingId = id;
  render();
  // render() has just put the input in the page, so we can focus it now
  const editInput = list.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

function commitEdit(id, value) {
  if (editingId !== id) return; // already finished (e.g. Enter, then blur fires too)
  cancelPendingEditBlur();
  const text = value.trim();
  const task = tasks.find((t) => t.id === id);
  if (task && text) task.text = text; // empty text = cancel, keep the old text
  editingId = null;
  saveTasks();
  render();
}

function cancelEdit() {
  cancelPendingEditBlur();
  editingId = null;
  render();
}

function clearCompleted() {
  tasks = tasks.filter((t) => !t.done);
  saveTasks();
  render();
}

// ---- Dates ----
// Due dates are stored as "YYYY-MM-DD" text. That format compares correctly
// with < (e.g. "2026-12-27" < "2026-12-28"), which makes overdue checks easy.

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayString() {
  return dateKey(new Date(trustedNow()));
}

function tomorrowString() {
  const now = new Date(trustedNow());
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
}

// The day a task belongs to: its due date when it has one, otherwise the day
// it was created (so a normal Today task that is not finished on its day
// becomes Delayed the next day).
function taskDay(task) {
  return task.due || task.created || todayString();
}

function formatDue(due) {
  // new Date("2026-12-28") is read as UTC midnight, which can show the wrong
  // day in some time zones — so we build the date from its parts in local time.
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(LOCALES[currentLang] || LOCALES.en, {
    month: "short",
    day: "numeric",
  });
}

// ---- Sound effects (check-off chime + timer finish) ----
// Small synthesised tones with the Web Audio API. No audio files needed.
// The AudioContext is created on the first user action because browsers block
// sound that starts without one.

let audioCtx = null;

function getAudioContext() {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(ctx, freq, start, duration, volume = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playCheckSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 659.25, now, 0.3, 0.18); // E5
  playTone(ctx, 880, now + 0.09, 0.3, 0.18); // A5
}

function playFinishSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Louder and a little longer than before so the end of a session is heard
  // clearly over the background sound.
  [659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
    playTone(ctx, freq, now + i * 0.16, 0.7, 0.36); // E5, G5, C6, E6
  });
}

// ---- Calm background sounds (real recordings) ----
// Five real recordings live in sounds/ and play through one looping <audio>
// element. Starting a sound fades the previous one out and fades the new one
// in, so switching between sounds feels smooth.

const AMBIENT_VOLUME = 0.7;
const FADE_STEP_MS = 35;

let ambient = null; // { track, audio, timer }

function clearAmbientFade(entry) {
  if (entry.timer) {
    clearInterval(entry.timer);
    entry.timer = null;
  }
}

function fadeInAmbient(entry) {
  clearAmbientFade(entry);
  let step = 0;
  const steps = 20; // ~0.7s fade-in
  entry.timer = setInterval(() => {
    if (ambient !== entry) {
      clearAmbientFade(entry);
      return;
    }
    step++;
    try {
      entry.audio.volume = Math.min(1, (AMBIENT_VOLUME * step) / steps);
    } catch {
      // Some browsers (e.g. iOS) do not allow changing the volume
    }
    if (step >= steps) clearAmbientFade(entry);
  }, FADE_STEP_MS);
}

function fadeOutAmbient(entry) {
  clearAmbientFade(entry);
  let from = 0;
  try {
    from = entry.audio.volume;
  } catch {
    from = 0;
  }
  let step = 0;
  const steps = 12; // ~0.4s fade-out
  entry.timer = setInterval(() => {
    step++;
    try {
      entry.audio.volume = Math.max(0, from * (1 - step / steps));
    } catch {
      // ignore volume errors
    }
    if (step >= steps) {
      clearAmbientFade(entry);
      entry.audio.pause();
      entry.audio.removeAttribute("src");
      try {
        entry.audio.load();
      } catch {
        // ignore
      }
    }
  }, FADE_STEP_MS);
}

function startAmbient(track) {
  const info = SOUND_TRACKS[track];
  if (!info) return;

  stopAmbient();

  const audio = new Audio(info.file);
  audio.loop = true;
  audio.preload = "auto";
  try {
    audio.volume = 0;
  } catch {
    // ignore volume errors
  }

  const entry = { track, audio, timer: null };
  ambient = entry;

  // If the file is missing or cannot be decoded, fall back to "not playing"
  audio.addEventListener("error", () => {
    if (ambient === entry) {
      clearAmbientFade(entry);
      ambient = null;
      updateSoundUI();
    }
  });

  const playing = audio.play();
  if (playing && typeof playing.catch === "function") {
    playing.catch(() => {
      if (ambient === entry) {
        clearAmbientFade(entry);
        ambient = null;
        updateSoundUI();
      }
    });
  }

  fadeInAmbient(entry);
  updateSoundUI();
}

function stopAmbient() {
  if (!ambient) return;
  const entry = ambient;
  ambient = null;
  updateSoundUI();
  fadeOutAmbient(entry);
}

function updateSoundUI() {
  const on = Boolean(ambient);
  soundToggle.textContent = on ? t("songs.toggleOff") : t("songs.toggleOn");
  soundToggle.setAttribute("aria-pressed", String(on));

  songBtns.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.sound === farm.sound);
    btn.classList.toggle("is-playing", on && btn.dataset.sound === farm.sound);
  });

  songsHint.textContent =
    on && ambient
      ? t("songs.playing", { name: t(SOUND_TRACKS[ambient.track].key) })
      : t("songs.hint");
}

// ---- Farm ----
// Focus timer sessions grow the garden. Each focus length maps to one plant:
// 10-19 min -> apple, 20-39 min -> banana, 40+ min -> orange (under 10 -> no plant).
// Every finished focus session adds 1 upgrade to its plant. The plant shows
// three visual levels (sprout, growing, almost ripe). The 10th upgrade turns
// it into its fruit, which is saved in farm.fruits; that plant then restarts
// from 0. Checking off tasks no longer changes the farm (it only plays a chime).

function toSafeCount(value, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return max === undefined ? n : Math.min(max, n);
}

function readCounts(raw, max) {
  const counts = freshCounts();
  if (raw && typeof raw === "object") {
    PLANT_TYPES.forEach((type) => {
      counts[type] = toSafeCount(raw[type], max);
    });
  }
  return counts;
}

function freshStreak() {
  return { totalMinutes: 0, days: 0, best: 0, lastDay: null };
}

function readStreak(raw) {
  const streak = freshStreak();
  if (raw && typeof raw === "object") {
    streak.totalMinutes = toSafeCount(raw.totalMinutes);
    streak.days = toSafeCount(raw.days, 100000);
    streak.best = toSafeCount(raw.best, 100000);
    const dayOk = typeof raw.lastDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay);
    streak.lastDay = dayOk ? raw.lastDay : null;
    if (!streak.lastDay) streak.days = 0;
  }
  return streak;
}

// Local calendar day as YYYY-MM-DD (the streak follows the user's own clock).
function pad2(n) {
  return String(n).padStart(2, "0");
}

// Local calendar day as YYYY-MM-DD. Rewards use the trusted clock so changing
// the device date can never create extra streak days or watering days.
function localDayKey(date = new Date(trustedNow())) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// Noon avoids daylight-saving gaps when counting whole days between keys.
function dayKeyTime(key) {
  const parts = key.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
}

function daysBetweenKeys(fromKey, toKey) {
  return Math.round((dayKeyTime(toKey) - dayKeyTime(fromKey)) / 86400000);
}

// A saved farm name that is just one of the built-in "My Farm" defaults should
// keep following the current language instead of being frozen in one language.
function isDefaultFarmName(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return false;
  return LANGUAGES.some((lang) => {
    const dict = TRANSLATIONS[lang];
    return Boolean(dict) && cleaned === dict["farm.defaultName"];
  });
}

function readOnboardingStep(value) {
  const step = Number(value);
  return step === 2 || step === 3 ? step : 1;
}

function loadFarm() {
  try {
    const raw = localStorage.getItem(FARM_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      const savedName = typeof parsed.name === "string" ? parsed.name : "";
      const onboarded = Boolean(parsed.onboarded);
      return {
        name: isDefaultFarmName(savedName) ? "" : savedName,
        sound: typeof parsed.sound === "string" && parsed.sound in SOUND_TRACKS ? parsed.sound : null,
        soundOn: parsed.soundOn !== false, // sound is on by default once chosen
        // Older farms have no saved character: fall back to Milo (male).
        character: CHARACTERS.includes(parsed.character) ? parsed.character : DEFAULT_CHARACTER,
        onboarded,
        // Remember how far the visitor got in onboarding so a reload resumes there.
        onboardingStep: onboarded ? 1 : readOnboardingStep(parsed.onboardingStep),
        // Old farms (growth/rewarded) simply start with empty plants and fruits.
        plants: readCounts(parsed.plants, PLANT_MAX_UPGRADES - 1),
        fruits: readCounts(parsed.fruits),
        streak: readStreak(parsed.streak),
        wateredOn:
          typeof parsed.wateredOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.wateredOn)
            ? parsed.wateredOn
            : null,
      };
    }
  } catch {
    // fall through to a fresh farm
  }
  return {
    name: "",
    sound: null,
    soundOn: true,
    character: DEFAULT_CHARACTER,
    onboarded: false,
    onboardingStep: 1,
    plants: freshCounts(),
    fruits: freshCounts(),
    streak: freshStreak(),
    wateredOn: null,
  };
}

function saveFarm() {
  try {
    localStorage.setItem(FARM_KEY, JSON.stringify(farm));
  } catch {
    // ignore storage errors
  }
}

let harvestFx = null; // { type } while a freshly harvested fruit is celebrated on the farm
let harvestFxTimer = null;

function clearHarvestFx() {
  if (harvestFxTimer) clearTimeout(harvestFxTimer);
  harvestFxTimer = null;
  harvestFx = null;
}

// Show the ripe plant with its big fruit for a few seconds after harvesting.
function showHarvestFx(type) {
  if (harvestFxTimer) clearTimeout(harvestFxTimer);
  harvestFx = { type };
  harvestFxTimer = setTimeout(() => {
    harvestFxTimer = null;
    harvestFx = null;
    renderFarm();
  }, 5000);
}

// Give one finished focus session to the matching plant (minutes = the focus
// length that was chosen when that session started). Returns what happened so
// the finish notice can tell the user.
function awardFocusSession(minutes) {
  const type = plantTypeForMinutes(minutes);
  const result = {
    type,
    minutes,
    upgrades: type ? farm.plants[type] + 1 : null,
    harvested: false,
  };

  // Streak: every finished focus session adds its minutes to the lifetime
  // total. The streak stays locked until 60 minutes are reached in total, then
  // it counts consecutive local days with at least one finished focus session.
  if (!farm.streak) farm.streak = freshStreak();
  const streak = farm.streak;
  const streakWasOn = toSafeCount(streak.totalMinutes) >= STREAK_UNLOCK_MINUTES;
  streak.totalMinutes = toSafeCount(streak.totalMinutes) + toSafeCount(minutes);
  const today = localDayKey();
  if (streak.lastDay === today) {
    if (streak.days < 1) streak.days = 1;
  } else if (streak.lastDay && daysBetweenKeys(streak.lastDay, today) === 1 && streak.days > 0) {
    streak.days = toSafeCount(streak.days) + 1;
  } else {
    streak.days = 1;
  }
  streak.lastDay = today;
  streak.best = Math.max(toSafeCount(streak.best), streak.days);
  const streakNowOn = streak.totalMinutes >= STREAK_UNLOCK_MINUTES;
  result.streak = {
    unlocked: streakNowOn,
    unlockedNow: !streakWasOn && streakNowOn,
    days: streak.days,
    totalMinutes: streak.totalMinutes,
  };

  clearHarvestFx();
  if (type) {
    if (result.upgrades >= PLANT_MAX_UPGRADES) {
      farm.plants[type] = 0;
      farm.fruits[type] = toSafeCount(farm.fruits[type]) + 1;
      result.harvested = true;
      result.upgrades = 0;
    } else {
      farm.plants[type] = result.upgrades;
    }
  }

  saveFarm();
  if (result.harvested) showHarvestFx(type);
  renderFarm({ type, harvested: result.harvested });
  return result;
}

function createPlantCard(type, nextType, animation = {}) {
  const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
  const level = plantLevelFor(upgrades);
  const harvestShow = Boolean(harvestFx && harvestFx.type === type);
  const iconStage = harvestShow ? 4 : level;

  const card = document.createElement("div");
  card.className = "plant-card" + (type === nextType ? " is-next" : "");
  card.dataset.plant = type;
  if (harvestShow) card.classList.add("is-harvested");
  else if (animation.type === type) card.classList.add("is-growing");

  const head = document.createElement("div");
  head.className = "plant-card-head";

  const stage = document.createElement("span");
  stage.className =
    "plant-card-stage" + (iconStage === 0 ? " is-empty" : "") + (iconStage === 4 ? " is-ripe" : "");
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML = iconStage === 0 ? soilSvg() : plantSvg(type, iconStage);

  const title = document.createElement("div");
  title.className = "plant-card-title";
  const nameEl = document.createElement("strong");
  nameEl.textContent = t(`plant.${type}`);
  const ruleEl = document.createElement("span");
  ruleEl.className = "plant-card-rule";
  ruleEl.textContent = t(`plant.rule.${type}`);
  title.append(nameEl, ruleEl);

  const upgradeEl = document.createElement("span");
  upgradeEl.className = "plant-card-count";
  upgradeEl.textContent = `${upgrades}/${PLANT_MAX_UPGRADES}`;

  head.append(stage, title, upgradeEl);

  const pips = document.createElement("div");
  pips.className = "plant-pips";
  pips.setAttribute("role", "progressbar");
  pips.setAttribute("aria-valuemin", "0");
  pips.setAttribute("aria-valuemax", String(PLANT_MAX_UPGRADES));
  pips.setAttribute("aria-valuenow", String(upgrades));
  pips.setAttribute("aria-label", t("plant.progress", { plant: t(`plant.${type}`) }));
  for (let i = 0; i < PLANT_MAX_UPGRADES; i++) {
    const pip = document.createElement("span");
    pip.className = "pip" + (i < upgrades ? " is-filled" : "");
    pips.append(pip);
  }

  const foot = document.createElement("div");
  foot.className = "plant-card-foot";
  const levelEl = document.createElement("span");
  levelEl.className = "plant-card-level";
  levelEl.textContent = harvestShow ? t("plant.harvested") : t(level === 0 ? "plant.empty" : `plant.level${level}`);
  const rewardEl = document.createElement("span");
  rewardEl.className = "plant-card-reward";
  rewardEl.textContent = t("plant.reward", { fruit: t(`fruit.${type}`) });
  foot.append(levelEl, rewardEl);

  card.append(head, pips, foot);
  return card;
}

// What the streak card should show right now. The streak only counts while it
// is alive: a missed day (two or more days since the last focus session) breaks
// it, and focusing again starts a new streak at 1.
function getStreakView(today = localDayKey()) {
  const streak = (farm && farm.streak) || freshStreak();
  const total = toSafeCount(streak.totalMinutes);
  const goal = STREAK_UNLOCK_MINUTES;
  const savedBest = toSafeCount(streak.best);
  if (total < goal) {
    return { unlocked: false, state: "locked", days: 0, best: savedBest, total, done: total, goal };
  }
  let days = toSafeCount(streak.days);
  let state = "active";
  if (!streak.lastDay) {
    days = 0;
    state = "broken";
  } else {
    const gap = daysBetweenKeys(streak.lastDay, today);
    if (gap >= 2) {
      days = 0;
      state = "broken";
    } else if (gap === 1) {
      state = "dueToday";
    } else if (days < 1) {
      days = 0;
      state = "broken";
    }
  }
  return { unlocked: true, state, days, best: Math.max(savedBest, days), total, done: goal, goal };
}

// The pond under the plants opens once the focus streak is complete (the
// same one-hour total that turns the streak card on). While it is open it can
// water the plants once per local day; watering is a care action, it never
// replaces focus sessions for growth.
function getWaterState(today = localDayKey()) {
  const streak = getStreakView(today);
  const unlocked = streak.unlocked;
  const wateredToday = unlocked && farm.wateredOn === today;
  return {
    unlocked,
    wateredToday,
    state: !unlocked ? "locked" : wateredToday ? "watered" : "ready",
    done: Math.min(streak.goal, Math.max(0, streak.done)),
    goal: streak.goal,
  };
}

function renderWater() {
  if (!farmWaterBtn) return;
  const water = getWaterState();
  farmWaterBtn.dataset.state = water.state;
  farmWaterBtn.classList.toggle("is-locked", water.state === "locked");
  farmWaterBtn.classList.toggle("is-ready", water.state === "ready");
  farmWaterBtn.classList.toggle("is-watered", water.state === "watered");
  const canWater = water.state === "ready";
  farmWaterBtn.disabled = !canWater;
  farmWaterBtn.setAttribute("aria-disabled", String(!canWater));
  if (waterStatusEl) {
    waterStatusEl.textContent =
      water.state === "locked"
        ? t("water.lockedHint", { done: water.done, goal: water.goal })
        : water.state === "watered"
          ? t("water.wateredToday")
          : t("water.readyHint");
  }
}

let waterFxTimer = null;

function waterPlants() {
  if (!farmWaterBtn) return;
  const water = getWaterState();
  if (water.state !== "ready") return;

  farm.wateredOn = localDayKey();
  saveFarm();
  renderWater();

  if (farmGardenEl) {
    farmGardenEl.classList.remove("is-watering");
    void farmGardenEl.offsetWidth; // restart the droplets if triggered again
    farmGardenEl.classList.add("is-watering");
  }
  farmWaterBtn.classList.add("is-watering");
  if (waterFxTimer) clearTimeout(waterFxTimer);
  waterFxTimer = setTimeout(() => {
    waterFxTimer = null;
    if (farmGardenEl) farmGardenEl.classList.remove("is-watering");
    if (farmWaterBtn) farmWaterBtn.classList.remove("is-watering");
  }, 1500);
}

function renderStreak() {
  if (!streakCard) {
    renderWater();
    return;
  }
  const view = getStreakView();
  const on = view.unlocked;

  streakCard.classList.toggle("is-on", on);
  streakCard.classList.toggle("is-locked", !on);
  streakCard.dataset.state = view.state;

  let valueText;
  let hintText;
  if (!on) {
    valueText = t("streak.locked");
    hintText = t("streak.lockedHint", { done: view.done, goal: view.goal });
  } else {
    valueText = view.days === 1 ? t("streak.day") : t("streak.days", { n: view.days });
    hintText =
      view.state === "active"
        ? t("streak.keepToday")
        : view.state === "dueToday"
          ? t("streak.keepTomorrow")
          : t("streak.broken");
  }

  if (streakValue) streakValue.textContent = valueText;
  if (streakHint) streakHint.textContent = hintText;
  if (streakBestEl) {
    const best = toSafeCount(view.best);
    if (best > 0) {
      streakBestEl.textContent = best === 1 ? t("streak.bestOne") : t("streak.best", { n: best });
      streakBestEl.hidden = false;
    } else {
      streakBestEl.textContent = "";
      streakBestEl.hidden = true;
    }
  }
  if (streakProgress) {
    const clamped = Math.min(view.goal, Math.max(0, view.done));
    streakProgress.hidden = on;
    streakProgress.setAttribute("aria-valuemax", String(view.goal));
    streakProgress.setAttribute("aria-valuenow", String(clamped));
    streakProgress.setAttribute("aria-valuetext", hintText);
    if (streakProgressFill) streakProgressFill.style.width = `${(clamped / view.goal) * 100}%`;
  }

  renderWater();
}

function renderFarm(animation = {}) {
  farmTitleEl.textContent = farm.name || t("farm.defaultName");

  // The plant the current (or next) focus timer will grow.
  const nextMinutes = focusSessionMinutes != null ? focusSessionMinutes : settings.focus;
  const nextType = plantTypeForMinutes(nextMinutes);

  // Garden: one dirt plot per plant type, each showing its real growth stage.
  // Fruit only appears on the plot for the harvest moment. Under the plots is
  // the farm pond, which stays locked until the focus streak is complete.
  if (farmPlotsEl) {
    const plots = PLANT_TYPES.map((type) => {
      const upgrades = toSafeCount(farm.plants[type], PLANT_MAX_UPGRADES - 1);
      const level = plantLevelFor(upgrades);
      const harvestShow = Boolean(harvestFx && harvestFx.type === type);
      const shownStage = harvestShow ? 4 : level;

      const plot = document.createElement("div");
      plot.className =
        `plot plot--${type} stage-${shownStage}` +
        (level >= 3 && !harvestShow ? " is-mature" : "") +
        (harvestShow ? " is-harvested" : "");
      plot.dataset.plant = type;
      plot.dataset.stage = String(shownStage);
      if (animation.type === type && !animation.harvested) plot.classList.add("is-new");

      const dropsEl = document.createElement("span");
      dropsEl.className = "plot-drops";
      dropsEl.setAttribute("aria-hidden", "true");

      const plantEl = document.createElement("span");
      plantEl.className = "plant";
      plantEl.innerHTML = plantSvg(type, shownStage); // stage 0 = bare soil with a seed hole

      const signEl = document.createElement("span");
      signEl.className = "plot-sign";
      signEl.textContent = t(`plant.short.${type}`);

      plot.append(dropsEl, plantEl, signEl);
      return plot;
    });
    farmPlotsEl.replaceChildren(...plots);
  }

  if (plantCardsEl) {
    plantCardsEl.replaceChildren(...PLANT_TYPES.map((type) => createPlantCard(type, nextType, animation)));
  }

  if (farmNextEl) {
    farmNextEl.textContent = nextType
      ? t("farm.next", { minutes: nextMinutes, plant: t(`plant.${nextType}`) })
      : t("farm.nextNone", { minutes: nextMinutes });
  }

  if (fruitBasketEl) {
    const chips = PLANT_TYPES.map((type) => {
      const n = toSafeCount(farm.fruits[type]);
      const label = t("farm.basketItem", { fruit: t(`fruit.${type}`), n });
      const harvestShow = Boolean(harvestFx && harvestFx.type === type);
      const chip = document.createElement("span");
      chip.className = "fruit-chip" + (harvestShow ? " is-new" : "");
      chip.dataset.fruit = type;
      chip.setAttribute("aria-label", label);
      chip.title = label;

      const icon = document.createElement("span");
      icon.className = "fruit-chip-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = fruitSvg(type);

      const count = document.createElement("span");
      count.className = "fruit-chip-count";
      count.textContent = String(n);
      chip.append(icon, count);
      return chip;
    });
    fruitBasketEl.replaceChildren(...chips);
  }

  const totalFruits = PLANT_TYPES.reduce((sum, type) => sum + toSafeCount(farm.fruits[type]), 0);
  farmCountEl.textContent = t("farm.harvestCount", { n: totalFruits });

  renderStreak();
}

// ---- Character ----
// Draw the chosen character in the farm scene and keep both pickers (onboarding
// and farm header) in sync. The speech bubble follows the timer state.
function characterLabel(type) {
  return `${t(`character.${type}`)} · ${t(`character.${type}Tag`)}`;
}

function updateCompanionMood() {
  if (!companionBubbleEl) return;
  const key = timerId ? (timerMode === "focus" ? "character.focus" : "character.rest") : "character.idle";
  const text = t(key);
  if (companionBubbleEl.textContent !== text) companionBubbleEl.textContent = text;
  if (companionEl) companionEl.classList.toggle("is-focusing", Boolean(timerId));
}

function renderCharacter() {
  const type = CHARACTERS.includes(farm.character) ? farm.character : DEFAULT_CHARACTER;
  characterChoiceBtns.forEach((btn) => {
    const active = btn.dataset.characterChoice === type;
    btn.classList.toggle("is-selected", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  if (companionEl) companionEl.dataset.character = type;
  if (companionArtEl) {
    companionArtEl.innerHTML = characterSvg(type);
    companionArtEl.setAttribute("role", "img");
    companionArtEl.setAttribute("aria-label", characterLabel(type));
  }
  updateCompanionMood();
}

// ---- Onboarding ----

function syncOnboardingSoundUI() {
  soundChoiceBtns.forEach((btn) => {
    btn.classList.toggle("is-selected", Boolean(farm.sound) && btn.dataset.sound === farm.sound);
  });
  if (soundContinueBtn) soundContinueBtn.hidden = !farm.sound;
}

function onboardingResumeStep() {
  const step = readOnboardingStep(farm && farm.onboardingStep);
  if (step === 3) return farm.sound ? 3 : 2;
  return step;
}

function showOnboardingStep(step) {
  // Never show the onboarding picker behind the language gate, account gate or
  // the mandatory intro video.
  if (
    !isLoggedIn() ||
    needsIntroVideo() ||
    (languageGate && !languageGate.hidden)
  ) {
    onboardingEl.hidden = true;
    syncModalState();
    return;
  }
  onboardingEl.hidden = false;
  syncOnboardingSoundUI();
  onboardingSteps.forEach((el) => {
    el.hidden = Number(el.dataset.step) !== step;
  });
  if (step === 1) {
    farmNameInput.focus();
  } else {
    // The clicked "Continue" button is now inside a hidden step: move focus to
    // the first control of the new step so keyboard users are not left behind.
    const current = document.activeElement;
    if (!current || !onboardingEl.contains(current) || current.closest("[hidden]")) {
      const first = focusableIn(onboardingEl)[0];
      if (first) first.focus();
    }
  }
  if (step === 3) introFarmName.textContent = farm.name || t("farm.defaultName");
  syncModalState();
}

// ---- Study timer ----

function formatClock(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function renderTimer() {
  const modeName = t(timerMode === "focus" ? "timer.focus" : "timer.break");
  timerDisplay.textContent = formatClock(remainingSeconds);
  timerToggle.textContent = timerId ? t("timer.pause") : t("timer.start");
  timerModeLabel.textContent = modeName;

  // Drain the ring as time passes: full circle at the start, empty at 0.
  const total = getTimerMinutes(timerMode) * 60;
  const elapsedFraction = Math.min(1, Math.max(0, 1 - remainingSeconds / total));
  timerProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * elapsedFraction);

  timerPanel.classList.toggle("is-running", Boolean(timerId));
  updateCompanionMood();

  document.title = timerId ? `${formatClock(remainingSeconds)} · ${modeName}` : t("app.title");
}

// The timer is saved after every change, so a refresh, a closed tab or a phone
// switching apps never sends it back to the starting time. A running timer
// stores its real end time (Date.now() ms), so time spent away is counted.
function saveTimerState() {
  try {
    localStorage.setItem(
      TIMER_KEY,
      JSON.stringify({
        mode: timerMode,
        running: Boolean(timerId),
        endAt: timerId ? timerEndAt : null,
        remainingSeconds,
        sessionMinutes: timerMode === "focus" ? focusSessionMinutes : null,
      })
    );
  } catch {
    // ignore storage errors
  }
}

function loadTimerState() {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return null;
    const mode = TIMER_MODES.includes(parsed.mode) ? parsed.mode : "focus";
    const maxSeconds = getTimerMinutes(mode) * 60;
    const savedRemaining = Number(parsed.remainingSeconds);
    const remaining = Number.isFinite(savedRemaining)
      ? Math.min(maxSeconds, Math.max(0, Math.round(savedRemaining)))
      : maxSeconds;
    const endAtRaw = Number(parsed.endAt);
    const endAt = Number.isFinite(endAtRaw) && endAtRaw > 0 ? endAtRaw : null;
    const sessionRaw = Number(parsed.sessionMinutes);
    const sessionMinutes = Number.isFinite(sessionRaw) && sessionRaw > 0 ? Math.round(sessionRaw) : null;
    return { mode, running: parsed.running === true && endAt !== null, endAt, remainingSeconds: remaining, sessionMinutes };
  } catch {
    return null;
  }
}

function applyTimerModeUI() {
  timerPanel.classList.toggle("is-break", timerMode === "break");
  modeButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.mode === timerMode));
}

// ---- Finish notification + one focus/break cycle ----

function renderTimerNotice() {
  if (!noticeFinishedMode || !timerNotice) return;
  const focusFinished = noticeFinishedMode === "focus";
  timerNotice.dataset.kind = focusFinished ? "break" : "done";
  timerNoticeIcon.textContent = focusFinished ? "🎉" : "✅";
  timerNoticeTitle.textContent = t(focusFinished ? "timer.focusDoneTitle" : "timer.breakDoneTitle");
  timerNoticeText.textContent = focusFinished
    ? t("timer.breakStarted", { minutes: getTimerMinutes("break") })
    : t("timer.cycleDone");

  // Extra line shown when a finished focus session grew or harvested a plant.
  timerNotice.dataset.harvest = noticeHarvest && noticeHarvest.harvested ? "true" : "false";
  if (timerNoticeFarm) {
    if (noticeHarvest) {
      timerNoticeFarm.hidden = false;
      if (!noticeHarvest.type) {
        // A focus session under 10 minutes adds no plant growth.
        timerNoticeFarm.dataset.kind = "short";
        timerNoticeFarm.textContent = t("timer.farmTooShort");
      } else {
        timerNoticeFarm.dataset.kind = noticeHarvest.harvested ? "harvest" : "growth";
        timerNoticeFarm.textContent = noticeHarvest.harvested
          ? t("timer.farmHarvest", { fruit: t(`fruit.${noticeHarvest.type}`) })
          : t("timer.farmGrow", {
              plant: t(`plant.${noticeHarvest.type}`),
              n: noticeHarvest.upgrades,
            });
      }
    } else {
      timerNoticeFarm.hidden = true;
      timerNoticeFarm.textContent = "";
      delete timerNoticeFarm.dataset.kind;
    }
  }
}

function showTimerNotice(finishedMode, harvest = null) {
  noticeFinishedMode = finishedMode;
  noticeHarvest = finishedMode === "focus" ? harvest : null;
  // The notice is optional markup: if an older cached index.html is missing
  // it, the timer cycle should still work.
  if (!timerNotice) return;
  renderTimerNotice();
  timerNotice.hidden = false;
  // Restart the pop animation even if a notice is already on screen
  timerNotice.classList.remove("is-popping");
  void timerNotice.offsetWidth;
  timerNotice.classList.add("is-popping");
  if (noticeTimeoutId) clearTimeout(noticeTimeoutId);
  noticeTimeoutId = setTimeout(hideTimerNotice, 10000);
}

function hideTimerNotice() {
  if (noticeTimeoutId) {
    clearTimeout(noticeTimeoutId);
    noticeTimeoutId = null;
  }
  noticeFinishedMode = null;
  noticeHarvest = null;
  if (!timerNotice) return;
  timerNotice.hidden = true;
  timerNotice.classList.remove("is-popping");
}

// Called when a period reaches 0. One focus + break cycle only:
//   focus -> award the session, switch to the break and start it automatically.
//   break -> stop completely and get ready for the next focus (press Start again).
// Only a finished FOCUS session grows the garden; breaks never give plants.
function finishTimerPeriod(finishedMode, finishedAt = trustedNow()) {
  stopTimer();
  if (finishedMode === "focus") {
    // Use the focus length chosen when this session started, not a number the
    // user may have typed while it was counting down.
    const minutes = focusSessionMinutes != null ? focusSessionMinutes : getTimerMinutes("focus");
    const harvest = awardFocusSession(minutes);
    submitFocusSession(minutes, finishedAt); // credit the leaderboard in the background
    focusSessionMinutes = null;
    timerMode = "break";
    remainingSeconds = getTimerMinutes("break") * 60;
    applyTimerModeUI();
    startTimer(); // starts counting the break automatically, saves state and redraws
    showTimerNotice("focus", harvest);
    return;
  }

  // Break finished: the single cycle is complete, so stop and reset to focus.
  focusSessionMinutes = null;
  timerMode = "focus";
  remainingSeconds = getTimerMinutes("focus") * 60;
  applyTimerModeUI();
  saveTimerState();
  renderTimer();
  showTimerNotice("break", null);
}

function restoreTimer() {
  const saved = loadTimerState();
  if (!saved) {
    applyTimerModeUI();
    return;
  }
  timerMode = saved.mode;
  // Restore the planned length of a focus session so a timer that finished
  // while the page was closed still grows the right plant.
  focusSessionMinutes = saved.mode === "focus" ? (saved.sessionMinutes != null ? saved.sessionMinutes : getTimerMinutes("focus")) : null;
  applyTimerModeUI();

  if (saved.running) {
    const now = trustedNow();
    const maxMs = getTimerMinutes(saved.mode) * 60 * 1000;
    let leftMs = saved.endAt - now;
    if (leftMs > maxMs) {
      // Saved end time is impossibly far away (old device-clock tampering or
      // corrupted data): cap it to one full cycle from now.
      leftMs = maxMs;
      timerEndAt = now + maxMs;
    } else if (leftMs > 0) {
      timerEndAt = saved.endAt;
    }
    if (leftMs > 0) {
      // Still running: keep counting against the same real end time
      remainingSeconds = Math.ceil(leftMs / 1000);
      timerId = setInterval(timerTick, 250);
      saveTimerState();
      renderTimer();
      return;
    }
    // It reached 0 while the page was closed: complete that period right away
    // (focus -> auto-start the break; break -> stop) and tell the user.
    stopTimer();
    remainingSeconds = 0;
    finishTimerPeriod(saved.mode, saved.endAt);
    return;
  }

  // Paused: keep the partial countdown; 0 means "fresh start"
  const maxSeconds = getTimerMinutes(timerMode) * 60;
  remainingSeconds = saved.remainingSeconds > 0 ? saved.remainingSeconds : maxSeconds;
  timerId = null;
  timerEndAt = null;
  renderTimer();
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
  timerEndAt = null;
}

// Leaving the account (logout, expired token, reset) must not leave a timer
// running in the background. Stop it, drop any finish notice and go back to a
// fresh focus countdown.
function haltActiveTimer() {
  stopTimer();
  hideTimerNotice();
  timerMode = "focus";
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes("focus") * 60;
  applyTimerModeUI();
  saveTimerState();
  renderTimer();
}

function startTimer() {
  if (remainingSeconds <= 0) remainingSeconds = getTimerMinutes(timerMode) * 60;
  if (timerMode === "focus" && focusSessionMinutes == null) focusSessionMinutes = getTimerMinutes("focus");
  // Count against the trusted clock, so the timer stays exact even if the
  // browser slows down background tabs and cannot be sped up by changing the
  // device date.
  timerEndAt = trustedNow() + remainingSeconds * 1000;
  persistTrustedClock(true);
  timerId = setInterval(timerTick, 250);
  saveTimerState();
  renderTimer();
}

function pauseTimer() {
  if (!timerId) return;
  const leftMs = Math.max(0, timerEndAt - trustedNow());
  clearInterval(timerId);
  timerId = null;
  timerEndAt = null;
  remainingSeconds = Math.ceil(leftMs / 1000);
  saveTimerState();
  renderTimer();
}

function setTimerMode(mode) {
  stopTimer();
  hideTimerNotice();
  timerMode = mode;
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes(mode) * 60;
  applyTimerModeUI();
  saveTimerState();
  renderFarm(); // refresh the "Focus N min -> plant" hint and highlighted card
  renderTimer();
}

function timerTick() {
  const leftMs = timerEndAt - trustedNow();
  remainingSeconds = Math.max(0, Math.ceil(leftMs / 1000));
  if (leftMs <= 0) {
    const finishedMode = timerMode;
    const finishedAt = timerEndAt || trustedNow();
    stopTimer();
    playFinishSound();
    // Focus finished -> auto-start the single break (which then stops).
    // Break finished -> finishTimerPeriod stops the timer for good.
    finishTimerPeriod(finishedMode, finishedAt);
    return;
  }
  renderTimer();
}

// ---- Timer duration inputs + day/night theme ----

function renderDurationInputs() {
  focusMinutesInput.value = String(settings.focus);
  breakMinutesInput.value = String(settings.break);
  focusModeBtn.textContent = t("timer.focusBtn", { n: settings.focus });
  breakModeBtn.textContent = t("timer.breakBtn", { n: settings.break });
}

function handleDurationChange(mode) {
  const field = mode === "focus" ? focusMinutesInput : breakMinutesInput;
  const previous = settings[mode];
  const next = clampSettingMinutes(field.value, previous);
  field.value = String(next); // always show the clean, clamped value

  if (next === previous) return;
  settings[mode] = next;
  saveSettings();
  renderDurationInputs();
  renderFarm(); // the highlighted plant follows the chosen focus length

  // If we just changed the length of the active mode AND the timer is not
  // running, reset it to show the new time. A running timer keeps counting —
  // editing a number must never wipe out study progress.
  if (mode === timerMode && !timerId) setTimerMode(timerMode);
}

function isDaytime(date = new Date()) {
  const hour = date.getHours();
  return hour >= DAY_START_HOUR && hour < DAY_END_HOUR;
}

function resolvedTheme() {
  if (settings.themeMode === "day") return "light";
  if (settings.themeMode === "night") return "dark";
  return isDaytime() ? "light" : "dark";
}

// The sun and moon cross the farm sky along an arc based on the real clock:
// sunrise at 06:00 on the left, noon at the top, sunset at 18:00 on the right,
// then the moon rises on the left at 18:00 and sets on the right at 06:00.
const SKY_START_X = 8; // percent from the left edge
const SKY_TRAVEL_X = 84; // percent travelled from left to right
const SKY_HORIZON_Y = 27; // percent from the top: behind the hills
const SKY_PEAK_LIFT = 19; // percent the arc rises at mid-session
let farmSkyReady = false;

function placeCelestialBody(el, progress) {
  const clamped = Math.min(1, Math.max(0, progress));
  const x = SKY_START_X + clamped * SKY_TRAVEL_X;
  const y = SKY_HORIZON_Y - Math.sin(clamped * Math.PI) * SKY_PEAK_LIFT;
  el.style.left = `${x.toFixed(2)}%`;
  el.style.top = `${y.toFixed(2)}%`;
}

function updateFarmSky(date = new Date()) {
  if (!farmScene || !farmSun || !farmMoon) return;

  // The first placement must be instant (no 10s slide from the CSS defaults).
  // Force a style flush with transitions off, then re-enable them for later
  // updates so the bodies drift smoothly as time passes.
  if (!farmSkyReady) {
    farmSun.style.transition = "none";
    farmMoon.style.transition = "none";
    if (farmGlow) farmGlow.style.transition = "none";
  }

  let showSun = false;
  let showMoon = false;
  let sunProgress = 0.5;
  let moonProgress = 0.5;

  if (settings.themeMode === "day") {
    // Forced Day: a bright high sun, no moon.
    showSun = true;
    sunProgress = 0.55;
  } else if (settings.themeMode === "night") {
    // Forced Night: a high moon at midnight.
    showMoon = true;
    moonProgress = 0.5;
  } else {
    // Auto: follow the real local time.
    const minutes = date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
    const dayStart = DAY_START_HOUR * 60;
    const dayEnd = DAY_END_HOUR * 60;
    const nightEnd = (24 + DAY_START_HOUR) * 60;
    if (minutes >= dayStart && minutes < dayEnd) {
      showSun = true;
      sunProgress = (minutes - dayStart) / (dayEnd - dayStart);
    } else {
      showMoon = true;
      const nightMinutes = minutes >= dayEnd ? minutes : minutes + 24 * 60;
      moonProgress = (nightMinutes - dayEnd) / (nightEnd - dayEnd);
    }
  }

  if (showSun) {
    placeCelestialBody(farmSun, sunProgress);
    farmSun.style.opacity = "1";
  } else {
    farmSun.style.opacity = "0";
  }

  if (showMoon) {
    placeCelestialBody(farmMoon, moonProgress);
    farmMoon.style.opacity = "1";
  } else {
    farmMoon.style.opacity = "0";
  }

  if (farmGlow) {
    if (showSun) {
      // Warm horizon glow that peaks while the sun is low (sunrise / sunset).
      const low = Math.max(0, 1 - Math.sin(sunProgress * Math.PI));
      const glow = Math.pow(low, 2) * 0.85;
      const x = SKY_START_X + sunProgress * SKY_TRAVEL_X;
      farmGlow.style.setProperty("--glow-x", `${x.toFixed(2)}%`);
      farmGlow.style.opacity = glow > 0.02 ? glow.toFixed(2) : "0";
    } else {
      farmGlow.style.opacity = "0";
    }
  }

  if (!farmSkyReady) {
    void farmScene.offsetWidth; // commit the initial positions without animating
    farmSun.style.transition = "";
    farmMoon.style.transition = "";
    if (farmGlow) farmGlow.style.transition = "";
    farmSkyReady = true;
  }
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", theme === "dark" ? "#0D1126" : "#F4F1EA");
  }
  updateFarmSky(new Date());

  skyIcon.textContent = theme === "dark" ? "🌙" : "☀️";
  if (settings.themeMode === "auto") {
    skyLabel.textContent = t(theme === "dark" ? "sky.autoNight" : "sky.autoDay");
  } else {
    skyLabel.textContent = t(settings.themeMode === "day" ? "sky.dayMode" : "sky.nightMode");
  }
  skyClock.textContent = new Date().toLocaleTimeString(TIME_LOCALES[currentLang] || TIME_LOCALES.en, {
    hour: "numeric",
    minute: "2-digit",
  });

  themeButtons.forEach((btn) => {
    const active = btn.dataset.themeMode === settings.themeMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

// ---- Language ----
// 1) Copy text from the dictionary onto every element that has a data-i18n* attribute.
// 2) Switch <html lang dir> so the layout flips for Arabic (RTL).
// 3) Redraw the parts built in JavaScript (tasks, farm, timer, sounds, theme bar).

function applyStaticText() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
  });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle));
  });

  langButtons.forEach((btn) => {
    const active = btn.dataset.lang === currentLang;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function applyLanguage(lang) {
  currentLang = LANGUAGES.includes(lang) ? lang : "en";
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";

  applyStaticText();
  introFarmName.textContent = farm.name || t("farm.defaultName");
  render();
  renderFarm();
  renderCharacter();
  renderTimer();
  renderDurationInputs();
  updateSoundUI();
  if (noticeFinishedMode) renderTimerNotice();
  applyTheme();
  syncResetButton();
  renderAccountUI();
  renderAuthGate();
  renderLeaderboard();
  updateIntroVideoUI();
}

// ---- Accounts + leaderboard API ----
// The app needs an account (username + password). The Worker stores only a
// salted PBKDF2 hash of the password and a SHA-256 of the login token; the
// browser keeps the token in localStorage. Focus sessions are queued on the
// device first and credited one finished session at a time.

function isTokenValue(value) {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

function isSessionIdValue(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  if (window.crypto && typeof window.crypto.getRandomValues === "function") {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Unsent focus sessions (offline queue) ----
// Kept separately from the login and grouped by username, so logging out,
// resetting, or an expired token never throws finished sessions away, and a
// different account on the same device can never send someone else's queue.

function pendingKeyFor(username) {
  return String(username || "").trim().toLowerCase();
}

function cleanPendingItem(item) {
  if (!item || typeof item !== "object") return null;
  if (!isSessionIdValue(item.sessionId)) return null;
  const minutes = Math.round(Number(item.minutes));
  if (!Number.isFinite(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) return null;
  let finishedAt = Number(item.finishedAt);
  const now = trustedNow();
  if (!Number.isFinite(finishedAt) || finishedAt <= 0 || finishedAt > now + 5 * 60 * 1000) {
    finishedAt = now;
  }
  const streakRaw = Math.round(Number(item.streak));
  const streak = Number.isFinite(streakRaw) ? Math.min(100000, Math.max(0, streakRaw)) : 0;
  return {
    sessionId: item.sessionId,
    minutes,
    finishedAt: Math.round(finishedAt),
    streak,
  };
}

function readPendingMap() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((name) => {
      if (!Array.isArray(parsed[name])) return;
      const items = parsed[name]
        .map(cleanPendingItem)
        .filter(Boolean)
        .slice(-MAX_PENDING_PER_USER);
      if (items.length) out[pendingKeyFor(name)] = items;
    });
    return out;
  } catch {
    return {};
  }
}

function writePendingMap(map) {
  try {
    if (Object.keys(map).length === 0) localStorage.removeItem(PENDING_KEY);
    else localStorage.setItem(PENDING_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function loadPendingSessions(username) {
  return readPendingMap()[pendingKeyFor(username)] || [];
}

function savePendingSessions(username, items) {
  const key = pendingKeyFor(username);
  if (!key) return;
  const map = readPendingMap();
  const cleaned = items
    .map(cleanPendingItem)
    .filter(Boolean)
    .slice(-MAX_PENDING_PER_USER);
  if (cleaned.length) map[key] = cleaned;
  else delete map[key];
  writePendingMap(map);
}

function loadAuth() {
  const fresh = () => ({ token: "", username: "" });
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return fresh();
    const token = isTokenValue(parsed.token) ? parsed.token : "";
    const username = typeof parsed.username === "string" ? parsed.username.trim().slice(0, 16) : "";
    // Older versions stored the queue inside the login object. Move it to the
    // per-username queue with the old session ids, counted as finishing now.
    if (username && Array.isArray(parsed.pending)) {
      const migrated = parsed.pending
        .map((item) =>
          item
            ? cleanPendingItem({
                sessionId: item.sessionId,
                minutes: item.minutes,
                finishedAt: trustedNow(),
                streak: 0,
              })
            : null
        )
        .filter(Boolean);
      if (migrated.length) {
        const current = loadPendingSessions(username);
        const known = new Set(current.map((item) => item.sessionId));
        const merged = current.concat(migrated.filter((item) => !known.has(item.sessionId)));
        savePendingSessions(username, merged);
      }
      delete parsed.pending;
      try {
        localStorage.setItem(AUTH_KEY, JSON.stringify(parsed));
      } catch {
        // ignore storage errors
      }
    }
    if (!token || !username) return fresh();
    return { token, username };
  } catch {
    return fresh();
  }
}

function saveAuth() {
  try {
    // Never store the queue inside the login object any more; it lives in
    // PENDING_KEY, grouped by username.
    localStorage.setItem(AUTH_KEY, JSON.stringify({ token: auth.token, username: auth.username }));
  } catch {
    // ignore storage errors
  }
}

function isLoggedIn() {
  return Boolean(auth.token);
}

function hasReturningAccount() {
  try {
    return localStorage.getItem(RETURNING_KEY) === "1";
  } catch {
    return false;
  }
}

function markReturningAccount() {
  try {
    localStorage.setItem(RETURNING_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

// Fresh device -> offer account creation. If this device already has tasks, a
// farm, progress through onboarding, or has logged in before -> show the log-in
// tab first.
function defaultAuthMode() {
  if (
    tasks.length > 0 ||
    farm.onboarded ||
    farm.name ||
    farm.sound ||
    farm.onboardingStep > 1 ||
    hasReturningAccount()
  ) {
    return "login";
  }
  return "signup";
}

function apiError(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

function apiRequest(path, options = {}) {
  if (typeof fetch !== "function") return Promise.reject(apiError("network"));
  const init = { method: options.method || "GET", headers: {} };
  if (options.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  const token = options.token !== undefined ? options.token : auth.token;
  if (token) init.headers["Authorization"] = `Bearer ${token}`;
  // Never wait forever on a stuck request: give up after 15 seconds.
  let controller = null;
  let timeoutId = null;
  if (typeof AbortController === "function") {
    controller = new AbortController();
    init.signal = controller.signal;
    timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  }
  const startedMono = monoNow();
  return fetch(LEADERBOARD_API + path, init)
    .catch(() => {
      // The browser never got a reply (offline, DNS, CORS, blocked request, timeout).
      throw apiError("network");
    })
    .then((res) =>
      res
        .json()
        .catch(() => ({}))
        .then((data) => {
          // Server time is authoritative for the anti-cheat clock, even on
          // error replies such as daily/time limits. Adding half the round
          // trip gives a close estimate of the time on receipt.
          if (data && data.serverTime !== undefined) {
            applyServerTime(data.serverTime, (monoNow() - startedMono) / 2);
          }
          if (!res.ok || !data || data.ok !== true) {
            const code =
              (data && data.error) || (res.status >= 500 ? "server_error" : "http_error");
            throw apiError(code);
          }
          return data;
        })
    )
    .finally(() => {
      if (timeoutId) clearTimeout(timeoutId);
    });
}

let clockSyncPromise = null;
let lastClockSyncMono = -Infinity;

// Ask the lightweight /health endpoint for the server clock (throttled).
// Failures are silent: offline the trusted clock keeps advancing monotonically.
function syncServerClock(force = false) {
  if (clockSyncPromise) return clockSyncPromise;
  const mono = monoNow();
  if (!force && mono - lastClockSyncMono < CLOCK_SYNC_INTERVAL_MS) return Promise.resolve(false);
  lastClockSyncMono = mono;
  clockSyncPromise = apiRequest("/health", { token: "" })
    .then((data) => Boolean(data && Number.isFinite(Number(data.serverTime))))
    .catch(() => false)
    .finally(() => {
      clockSyncPromise = null;
    });
  return clockSyncPromise;
}

// Same list as BANNED_WORDS in leaderboard/worker.js: keep them in sync.
const BANNED_USERNAME_WORDS = [
  "fuck", "shit", "bitch", "asshole", "dick", "porn", "slut", "whore",
  "كس", "شرموط", "خرا", "قحبة", "عاهرة",
];

let usernamePattern = null;
try {
  usernamePattern = new RegExp("^[\\p{L}\\p{N}][\\p{L}\\p{N} ._-]*$", "u");
} catch {
  usernamePattern = /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/;
}

function validateUsername(raw) {
  const name = String(raw == null ? "" : raw)
    .replace(/\s+/g, " ")
    .trim();
  if (name.length < 2 || name.length > 16) return { ok: false, key: "auth.usernameInvalid", name };
  if (!usernamePattern.test(name)) return { ok: false, key: "auth.usernameInvalid", name };
  if (/(https?:|www\.|\.com|\.net|\.org|@)/i.test(name)) {
    return { ok: false, key: "auth.usernameInvalid", name };
  }
  const normalized = name.normalize("NFKC").toLowerCase();
  if (BANNED_USERNAME_WORDS.some((word) => normalized.includes(word))) {
    return { ok: false, key: "auth.usernameBanned", name };
  }
  return { ok: true, name };
}

function validatePassword(raw) {
  const password = typeof raw === "string" ? raw : "";
  return password.length >= 6 && password.length <= 128;
}

// ---- Intro video gate ----
function introLanguage() {
  return LANGUAGES.includes(settings.lang) ? settings.lang : "en";
}

function introVideoSourceFor(lang = introLanguage()) {
  return INTRO_VIDEO_FILES[lang] || INTRO_VIDEO_FILES.en;
}

function introVideoPosterFor(lang = introLanguage()) {
  return INTRO_VIDEO_POSTERS[lang] || INTRO_VIDEO_POSTERS.en;
}

function updateIntroVideoUI() {
  if (!introVideoGate) return;
  const failed = introError;
  if (introVideoErrorEl) {
    introVideoErrorEl.textContent = failed ? t("intro.error") : "";
    introVideoErrorEl.hidden = !failed;
  }
  if (introVideoRetryBtn) introVideoRetryBtn.hidden = !failed;
  if (introVideoContinueBtn) {
    introVideoContinueBtn.disabled = !introReplay && !introEnded;
    const labelKey = introReplay ? "intro.back" : "intro.continue";
    introVideoContinueBtn.textContent = t(labelKey);
    introVideoContinueBtn.dataset.i18n = labelKey;
  }
  if (introVideoStatusEl) {
    let key = "";
    if (introReplay) key = introLoaded ? "intro.statusReplay" : "intro.loading";
    else if (failed) key = "";
    else if (introEnded) key = "intro.statusWatched";
    else if (!introLoaded) key = "intro.loading";
    else key = "intro.statusRequired";
    introVideoStatusEl.textContent = key ? t(key) : "";
    introVideoStatusEl.hidden = !key || failed;
    introVideoStatusEl.classList.toggle("is-ready", !introReplay && !failed && introEnded);
  }
}

function syncIntroVideoSource(force = false) {
  if (!introVideoEl) return;
  if (introVideoGate && introVideoGate.hidden && !force) return;
  const lang = introLanguage();
  if (!force && lang === introSourceLang) return;
  introSourceLang = lang;
  introEnded = false;
  introLoaded = false;
  introError = false;
  introVideoEl.pause();
  introVideoEl.setAttribute("poster", introVideoPosterFor(lang));
  introVideoEl.src = introVideoSourceFor(lang);
  introVideoEl.load();
  updateIntroVideoUI();
}

function openIntroVideoGate(replay = false) {
  if (!introVideoGate || !isLoggedIn()) return;
  const nextReplay = Boolean(replay);
  if (!nextReplay && !needsIntroVideo()) return;
  introReplay = nextReplay;
  introEnded = false;
  introLoaded = false;
  introError = false;
  if (onboardingEl) onboardingEl.hidden = true;
  introVideoGate.hidden = false;
  syncIntroVideoSource(true);
  if (introReplay && introVideoEl) {
    // Opened from a menu click, so the browser allows playback with sound.
    const attempt = introVideoEl.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  }
  updateIntroVideoUI();
  syncModalState();
}

function hideIntroVideoGate() {
  if (!introVideoGate) return;
  if (introVideoEl) introVideoEl.pause();
  introVideoGate.hidden = true;
  introReplay = false;
  introEnded = false;
  introError = false;
  introLoaded = false;
  updateIntroVideoUI();
  syncModalState();
}

function closeIntroReplay() {
  if (!introReplay) return;
  hideIntroVideoGate();
  if (input) input.focus();
}

function renderIntroVideoGate() {
  if (!introVideoGate) {
    syncModalState();
    return;
  }
  const languageReady = Boolean(settings.lang) && !(languageGate && !languageGate.hidden);
  const mandatory = needsIntroVideo();
  if (mandatory && languageReady && isLoggedIn()) {
    if (introVideoGate.hidden || introReplay) {
      openIntroVideoGate(false);
      return;
    }
    syncIntroVideoSource(false);
  } else if (!introVideoGate.hidden && (!introReplay || !isLoggedIn())) {
    hideIntroVideoGate();
    return;
  }
  if (!introVideoGate.hidden && introReplay) syncIntroVideoSource(false);
  syncModalState();
}

function handleIntroVideoContinue() {
  if (!introVideoGate || introVideoGate.hidden) return;
  if (introReplay) {
    closeIntroReplay();
    return;
  }
  if (!introEnded) return;
  if (needsIntroVideo()) markIntroVideoSeen(auth.username);
  hideIntroVideoGate();
  if (!farm.onboarded) {
    showOnboardingStep(onboardingResumeStep());
  } else if (input) {
    input.focus();
  }
}

function retryIntroVideo() {
  if (!introVideoEl || !introVideoGate || introVideoGate.hidden) return;
  introEnded = false;
  introLoaded = false;
  introError = false;
  updateIntroVideoUI();
  introVideoEl.load();
  const attempt = introVideoEl.play();
  if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
}

// ---- Modal locks: gates, onboarding and the menu ----
// Only the topmost dialog may receive focus or clicks. Everything behind it is
// marked `inert`, Tab / Shift+Tab loop inside the dialog, and focus that tries
// to escape is pulled back in.

const FOCUSABLE_SELECTOR =
  'a[href], button, input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])';

function activeOverlay() {
  if (languageGate && !languageGate.hidden) return languageGate;
  if (authGate && !authGate.hidden) return authGate;
  if (introVideoGate && !introVideoGate.hidden) return introVideoGate;
  if (onboardingEl && !onboardingEl.hidden) return onboardingEl;
  if (appMenu && !appMenu.hidden) return appMenu;
  return null;
}

function hasBlockingOverlay() {
  return (
    !isLoggedIn() ||
    Boolean(languageGate && !languageGate.hidden) ||
    Boolean(authGate && !authGate.hidden) ||
    Boolean(introVideoGate && !introVideoGate.hidden) ||
    Boolean(onboardingEl && !onboardingEl.hidden)
  );
}

function focusableIn(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.disabled) return false;
    if (el.tabIndex < 0) return false;
    if (el.closest("[hidden]")) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    return el.getClientRects().length > 0;
  });
}

function syncModalState() {
  const active = activeOverlay();
  [topbarEl, timerNotice, mainEl, appMenu, onboardingEl, languageGate, authGate, introVideoGate].forEach((root) => {
    if (!root) return;
    if (active && root !== active) root.setAttribute("inert", "");
    else root.removeAttribute("inert");
  });
  if (active !== lastOverlayRoot) {
    lastOverlayRoot = active;
    if (active && !active.contains(document.activeElement)) {
      const first = focusableIn(active)[0];
      if (first) first.focus();
    }
  }
}

// ---- Account gate ----

function renderAuthError() {
  if (!authErrorEl) return;
  if (authErrorKey) {
    authErrorEl.textContent = t(authErrorKey);
    authErrorEl.hidden = false;
  } else {
    authErrorEl.textContent = "";
    authErrorEl.hidden = true;
  }
}

// Show or hide the password text in both password fields (password + confirm).
function syncPasswordToggle() {
  const type = authPasswordVisible ? "text" : "password";
  if (authPasswordInput) authPasswordInput.type = type;
  if (authConfirmInput) authConfirmInput.type = type;
  if (authPasswordToggle) {
    authPasswordToggle.textContent = t(authPasswordVisible ? "auth.hidePassword" : "auth.showPassword");
  }
}

function setPasswordVisible(visible) {
  authPasswordVisible = Boolean(visible);
  syncPasswordToggle();
}

function renderAuthGate() {
  if (!authGate) return;
  // The language gate comes first; the account gate follows right after it.
  const blocked = !isLoggedIn() && Boolean(languageGate && languageGate.hidden);
  authGate.hidden = !blocked;
  authTabs.forEach((btn) => {
    const active = btn.dataset.authMode === authMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.disabled = authBusy;
  });
  if (authTitleEl) {
    authTitleEl.textContent = t(authMode === "signup" ? "auth.signupTitle" : "auth.loginTitle");
  }
  if (authCopyEl) {
    authCopyEl.textContent = t(authMode === "signup" ? "auth.signupCopy" : "auth.loginCopy");
  }
  if (authPasswordInput) {
    authPasswordInput.setAttribute("autocomplete", authMode === "signup" ? "new-password" : "current-password");
  }
  if (authConfirmField) authConfirmField.hidden = authMode !== "signup";
  syncPasswordToggle();
  if (authSubmitBtn) {
    const key = authBusy
      ? authMode === "signup"
        ? "auth.signingUp"
        : "auth.loggingIn"
      : authMode === "signup"
        ? "auth.signupBtn"
        : "auth.loginBtn";
    authSubmitBtn.textContent = t(key);
    authSubmitBtn.disabled = authBusy;
  }
  renderAuthError();
  if (authNoticeEl) {
    if (authNoticeKey) {
      authNoticeEl.textContent = t(authNoticeKey);
      authNoticeEl.hidden = false;
    } else {
      authNoticeEl.textContent = "";
      authNoticeEl.hidden = true;
    }
  }
  renderIntroVideoGate();
}

// One small status/error line in the menu or on the account gate.
function renderAccountMessage(el, message) {
  if (!el) return;
  if (!message || !message.key) {
    el.textContent = "";
    el.hidden = true;
    el.classList.remove("is-error");
    return;
  }
  el.textContent = t(message.key);
  el.hidden = false;
  el.classList.toggle("is-error", Boolean(message.error));
}

function renderAccountUI() {
  if (!accountNameEl) return;
  const loggedIn = isLoggedIn();
  accountNameEl.textContent = loggedIn ? t("account.signedInAs", { name: auth.username }) : "";
  if (authLogoutBtn) authLogoutBtn.disabled = !loggedIn || Boolean(accountBusy);
  if (authLogoutOthersBtn) {
    authLogoutOthersBtn.disabled = !loggedIn || Boolean(accountBusy);
    authLogoutOthersBtn.textContent = t(
      accountBusy === "logoutAll" ? "account.logoutOthersBusy" : "account.logoutOthers"
    );
  }
  if (changePasswordSubmitBtn) {
    changePasswordSubmitBtn.disabled = !loggedIn || Boolean(accountBusy);
    changePasswordSubmitBtn.textContent = t(
      accountBusy === "changePassword" ? "account.changePasswordBusy" : "account.changePasswordBtn"
    );
  }
  if (deleteAccountSubmitBtn) {
    deleteAccountSubmitBtn.disabled = !loggedIn || Boolean(accountBusy);
    deleteAccountSubmitBtn.textContent = t(
      accountBusy === "deleteAccount" ? "account.deleteAccountBusy" : "account.deleteAccountBtn"
    );
  }
  // Close the account panels whenever there is nobody signed in.
  if (!loggedIn) {
    if (changePasswordPanel) changePasswordPanel.open = false;
    if (deleteAccountPanel) deleteAccountPanel.open = false;
  }
  renderAccountMessage(accountMessageEl, accountMessage);
  renderAccountMessage(changePasswordMessageEl, changePasswordMessage);
  renderAccountMessage(deleteAccountMessageEl, deleteAccountMessage);
}

function resetAccountForms() {
  [currentPasswordInput, newPasswordInput, confirmNewPasswordInput, deleteAccountPasswordInput].forEach(
    (input) => {
      if (!input) return;
      input.value = "";
      input.removeAttribute("aria-invalid");
    }
  );
  if (changePasswordPanel) changePasswordPanel.open = false;
  if (deleteAccountPanel) deleteAccountPanel.open = false;
  accountMessage = null;
  changePasswordMessage = null;
  deleteAccountMessage = null;
}

function setChangePasswordMessage(key, isError) {
  changePasswordMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(changePasswordMessageEl, changePasswordMessage);
}

function setDeleteAccountMessage(key, isError) {
  deleteAccountMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(deleteAccountMessageEl, deleteAccountMessage);
}

function setAccountMessage(key, isError) {
  accountMessage = key ? { key, error: Boolean(isError) } : null;
  renderAccountMessage(accountMessageEl, accountMessage);
}

// Maps Worker error codes for account actions to the text shown in the menu.
function accountErrorKey(err) {
  const code = err && err.code;
  if (code === "wrong_password") return "account.wrongPassword";
  if (code === "same_password") return "account.samePassword";
  if (code === "weak_password") return "auth.passwordTooShort";
  if (code === "rate_limited") return "auth.rateLimited";
  if (code === "network" || code === "no_fetch") return "auth.offline";
  return "auth.serverError";
}

function setAuthError(key) {
  authErrorKey = key || "";
  renderAuthError();
}

function setAuthNotice(key) {
  authNoticeKey = key || "";
  if (authNoticeEl) {
    authNoticeEl.textContent = authNoticeKey ? t(authNoticeKey) : "";
    authNoticeEl.hidden = !authNoticeKey;
  }
}

function setAuthMode(mode) {
  if (authBusy) return;
  authMode = mode === "login" ? "login" : "signup";
  authErrorKey = "";
  setAuthNotice("");
  if (authUsernameInput) authUsernameInput.removeAttribute("aria-invalid");
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");
  if (authConfirmInput) {
    authConfirmInput.removeAttribute("aria-invalid");
    authConfirmInput.value = "";
  }
  renderAuthGate();
}

function clearAuthState() {
  authRequestId += 1; // ignore any signup/login/me reply still on its way
  pendingFlush = null;
  pendingSessions = []; // queued sessions stay in PENDING_KEY for this username
  boardRequestId += 1; // ignore any leaderboard reply still on its way
  boardState = "idle";
  boardData = null;
  auth = { token: "", username: "" };
  authBusy = false;
  authErrorKey = "";
  accountBusy = "";
  resetAccountForms();
  if (authConfirmInput) {
    authConfirmInput.value = "";
    authConfirmInput.removeAttribute("aria-invalid");
  }
  setPasswordVisible(false);
  if (onboardingEl) onboardingEl.hidden = true;
  if (introVideoGate && !introVideoGate.hidden) hideIntroVideoGate();
  // No timer may keep running (or grow the farm) behind the account gate.
  haltActiveTimer();
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore storage errors
  }
  renderAccountUI();
  renderLeaderboard();
  syncModalState();
}

// Log out on this device and bring the account gate back (tasks/farm stay).
function logout() {
  const token = auth.token;
  if (token) {
    apiRequest("/auth/logout", { method: "POST", token }).catch(() => {});
  }
  authMode = "login";
  setAuthNotice("");
  clearAuthState();
  closeMenu();
  renderAuthGate();
  if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
}

// Sign out every other device while keeping this one logged in.
function logoutOtherDevices() {
  if (!isLoggedIn() || accountBusy) return;
  const token = auth.token;
  accountBusy = "logoutAll";
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/logout-all", { method: "POST", body: {} })
    .then(() => {
      if (auth.token !== token) return;
      accountBusy = "";
      setAccountMessage("account.logoutOthersDone");
      renderAccountUI();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      setAccountMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

function handleChangePasswordSubmit(event) {
  if (event) event.preventDefault();
  if (!isLoggedIn() || accountBusy) return;
  const current = currentPasswordInput ? currentPasswordInput.value : "";
  const next = newPasswordInput ? newPasswordInput.value : "";
  const confirm = confirmNewPasswordInput ? confirmNewPasswordInput.value : "";
  [currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
    if (input) input.removeAttribute("aria-invalid");
  });
  if (!current) {
    if (currentPasswordInput) {
      currentPasswordInput.setAttribute("aria-invalid", "true");
      currentPasswordInput.focus();
    }
    setChangePasswordMessage("account.passwordRequired", true);
    return;
  }
  if (!validatePassword(next)) {
    if (newPasswordInput) {
      newPasswordInput.setAttribute("aria-invalid", "true");
      newPasswordInput.focus();
    }
    setChangePasswordMessage("auth.passwordTooShort", true);
    return;
  }
  if (next !== confirm) {
    if (confirmNewPasswordInput) {
      confirmNewPasswordInput.setAttribute("aria-invalid", "true");
      confirmNewPasswordInput.focus();
    }
    setChangePasswordMessage("auth.passwordMismatch", true);
    return;
  }
  if (next === current) {
    if (newPasswordInput) {
      newPasswordInput.setAttribute("aria-invalid", "true");
      newPasswordInput.focus();
    }
    setChangePasswordMessage("account.samePassword", true);
    return;
  }
  const token = auth.token;
  accountBusy = "changePassword";
  setChangePasswordMessage("");
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/change-password", {
    method: "POST",
    token,
    body: { currentPassword: current, newPassword: next },
  })
    .then(() => {
      if (auth.token !== token) return;
      accountBusy = "";
      [currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
        if (!input) return;
        input.value = "";
        input.removeAttribute("aria-invalid");
      });
      if (changePasswordPanel) changePasswordPanel.open = false;
      setChangePasswordMessage("");
      setAccountMessage("account.changePasswordDone");
      renderAccountUI();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      if (err && err.code === "wrong_password" && currentPasswordInput) {
        currentPasswordInput.setAttribute("aria-invalid", "true");
        currentPasswordInput.focus();
      }
      setChangePasswordMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

function handleDeleteAccountSubmit(event) {
  if (event) event.preventDefault();
  if (!isLoggedIn() || accountBusy) return;
  const password = deleteAccountPasswordInput ? deleteAccountPasswordInput.value : "";
  if (deleteAccountPasswordInput) deleteAccountPasswordInput.removeAttribute("aria-invalid");
  if (!password) {
    if (deleteAccountPasswordInput) {
      deleteAccountPasswordInput.setAttribute("aria-invalid", "true");
      deleteAccountPasswordInput.focus();
    }
    setDeleteAccountMessage("account.passwordRequired", true);
    return;
  }
  const token = auth.token;
  const username = auth.username;
  accountBusy = "deleteAccount";
  setDeleteAccountMessage("");
  setAccountMessage("");
  renderAccountUI();
  apiRequest("/auth/delete-account", { method: "POST", token, body: { password } })
    .then(() => {
      if (auth.token !== token) return;
      // Forget sessions queued for the deleted account so they can never be
      // credited to a future account with the same username.
      savePendingSessions(username, []);
      authMode = "login";
      authNoticeKey = "account.deleted";
      clearAuthState();
      closeMenu();
      renderAuthGate();
      if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
    })
    .catch((err) => {
      if (auth.token !== token) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      accountBusy = "";
      if (err && err.code === "wrong_password" && deleteAccountPasswordInput) {
        deleteAccountPasswordInput.setAttribute("aria-invalid", "true");
        deleteAccountPasswordInput.focus();
      }
      setDeleteAccountMessage(accountErrorKey(err), true);
      renderAccountUI();
    });
}

// The server no longer knows this token (logged out elsewhere, deleted, ...).
function handleUnauthorized() {
  authMode = "login";
  clearAuthState();
  authErrorKey = "auth.sessionExpired";
  closeMenu();
  renderAuthGate();
  if (authGate && !authGate.hidden && authUsernameInput) authUsernameInput.focus();
}

function verifyAuth() {
  if (!isLoggedIn()) return Promise.resolve();
  const activeAuth = auth;
  return apiRequest("/me")
    .then((data) => {
      if (auth !== activeAuth) return;
      markReturningAccount();
      const username = data.user && typeof data.user.username === "string" ? data.user.username : "";
      if (username && username !== auth.username) {
        auth.username = username;
        saveAuth();
        renderAccountUI();
        if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
      }
    })
    .catch((err) => {
      if (auth !== activeAuth) return;
      if (err && err.code === "unauthorized") handleUnauthorized();
    });
}

function handleAuthSubmit() {
  if (authBusy) return;
  const mode = authMode;
  const usernameResult = validateUsername(authUsernameInput ? authUsernameInput.value : "");
  const password = authPasswordInput ? authPasswordInput.value : "";
  if (!usernameResult.ok) {
    if (authUsernameInput) authUsernameInput.setAttribute("aria-invalid", "true");
    setAuthError(usernameResult.key || "auth.usernameInvalid");
    if (authUsernameInput) authUsernameInput.focus();
    return;
  }
  if (authUsernameInput) {
    authUsernameInput.removeAttribute("aria-invalid");
    authUsernameInput.value = usernameResult.name;
  }
  if (!validatePassword(password)) {
    if (authPasswordInput) authPasswordInput.setAttribute("aria-invalid", "true");
    setAuthError("auth.passwordTooShort");
    if (authPasswordInput) authPasswordInput.focus();
    return;
  }
  if (authConfirmInput) {
    if (mode === "signup" && authConfirmInput.value !== password) {
      authConfirmInput.setAttribute("aria-invalid", "true");
      authConfirmInput.focus();
      setAuthError("auth.passwordMismatch");
      return;
    }
    authConfirmInput.removeAttribute("aria-invalid");
  }
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");

  const requestId = authRequestId;
  authBusy = true;
  authErrorKey = "";
  renderAuthGate();
  apiRequest(mode === "signup" ? "/auth/signup" : "/auth/login", {
    method: "POST",
    body: { username: usernameResult.name, password },
    token: "", // not logged in yet
  })
    .then((data) => {
      if (requestId !== authRequestId) return;
      if (!isTokenValue(data.token)) throw new Error("bad_token");
      const username =
        data.user && typeof data.user.username === "string" && data.user.username.trim()
          ? data.user.username.trim().slice(0, 16)
          : usernameResult.name;
      authBusy = false;
      auth = { token: data.token, username };
      pendingSessions = loadPendingSessions(username);
      pendingFlush = null;
      saveAuth();
      markReturningAccount();
      if (authPasswordInput) authPasswordInput.value = "";
      if (authConfirmInput) {
        authConfirmInput.value = "";
        authConfirmInput.removeAttribute("aria-invalid");
      }
      if (authUsernameInput) authUsernameInput.value = "";
      authPasswordVisible = false;
      syncPasswordToggle();
      authErrorKey = "";
      renderAccountUI();
      renderAuthGate();
      renderLeaderboard();
      // Existing tasks and farm on this device stay; unfinished onboarding resumes
      // only after the mandatory intro video has been watched.
      if (!farm.onboarded) {
        showOnboardingStep(onboardingResumeStep());
      } else if (!needsIntroVideo() && input) {
        input.focus();
      }
      flushPendingSessions();
      if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange);
    })
    .catch((err) => {
      if (requestId !== authRequestId) return;
      authBusy = false;
      const code = err && err.code;
      if (code === "username_taken") setAuthError("auth.usernameTaken");
      else if (code === "username_banned") setAuthError("auth.usernameBanned");
      else if (code === "weak_password") setAuthError("auth.passwordTooShort");
      else if (code === "invalid_username") setAuthError("auth.usernameInvalid");
      else if (code === "invalid_credentials") setAuthError("auth.badCredentials");
      else if (code === "rate_limited") setAuthError("auth.rateLimited");
      else if (code === "network" || code === "no_fetch") setAuthError("auth.offline");
      else setAuthError("auth.serverError");
      renderAuthGate();
    });
}

// ---- Leaderboard ----

// Credit one finished focus session. It is queued on the device first, so a
// dropped connection never loses it; the queue is retried on the next visit.
// The real finish time and streak travel with the session so the leaderboard
// credits it to the day/week it actually happened.
function submitFocusSession(minutes, finishedAt = trustedNow()) {
  const rounded = Math.round(Number(minutes));
  if (!Number.isFinite(rounded) || rounded < MIN_MINUTES || rounded > MAX_MINUTES) return;
  if (!isLoggedIn()) return;
  const item = cleanPendingItem({
    sessionId: randomHex(16),
    minutes: rounded,
    finishedAt,
    streak: farm.streak ? farm.streak.days : 0,
  });
  if (!item) return;
  pendingSessions.push(item);
  if (pendingSessions.length > MAX_PENDING_PER_USER) {
    pendingSessions = pendingSessions.slice(-MAX_PENDING_PER_USER);
  }
  savePendingSessions(auth.username, pendingSessions);
  flushPendingSessions();
}

function flushPendingSessions() {
  if (pendingFlush) return pendingFlush;
  if (!isLoggedIn() || pendingSessions.length === 0) return Promise.resolve();
  const item = pendingSessions[0];
  const payload = {
    sessionId: item.sessionId,
    minutes: item.minutes,
    finishedAt: item.finishedAt,
    streak: item.streak,
  };
  const activeAuth = auth; // a logout/reset replaces this object
  const activeName = auth.username;
  let flushPromise = null;
  const finishFlush = () => {
    if (pendingFlush === flushPromise) pendingFlush = null;
  };
  flushPromise = apiRequest("/session", { method: "POST", body: payload })
    .then((data) => {
      if (auth !== activeAuth) {
        finishFlush();
        return null;
      }
      finishFlush();
      // Remove the sent item (and only it) from the current queue.
      pendingSessions = pendingSessions.filter((p) => p.sessionId !== item.sessionId);
      const credited = Math.max(0, Math.round(Number(data && data.credited)));
      if (data && data.duplicate !== true && credited > 0 && credited < item.minutes) {
        // Only part of the session fit under the daily cap: put the rest back
        // at the front of the queue with a fresh id, keeping its real finish time.
        const rest = cleanPendingItem({
          sessionId: randomHex(16),
          minutes: item.minutes - credited,
          finishedAt: item.finishedAt,
          streak: item.streak,
        });
        if (rest) pendingSessions.unshift(rest);
      }
      savePendingSessions(activeName, pendingSessions);
      if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
      return flushPendingSessions();
    })
    .catch((err) => {
      if (auth !== activeAuth) {
        finishFlush();
        return null;
      }
      finishFlush();
      const code = err && err.code;
      if (code === "unauthorized") {
        handleUnauthorized();
        return null;
      }
      if (code === "bad_minutes" || code === "bad_session") {
        // The server will never accept this one: drop it so it cannot block the queue.
        pendingSessions = pendingSessions.filter((p) => p.sessionId !== item.sessionId);
        savePendingSessions(activeName, pendingSessions);
        return flushPendingSessions();
      }
      // Network problem, server hiccup or daily_limit: keep the session queued
      // and try again later (next online event, menu open, reload or login).
      return null;
    });
  pendingFlush = flushPromise;
  return flushPromise;
}

function boardMessage(text) {
  const p = document.createElement("p");
  p.className = "board-message";
  p.textContent = text;
  return p;
}

function loadLeaderboard(range = boardRange, options = {}) {
  if (!boardListEl) return Promise.resolve();
  boardRange = range === "all" ? "all" : "week";
  const requestId = ++boardRequestId;
  if (!isLoggedIn()) {
    boardState = "idle";
    boardData = null;
    renderLeaderboard();
    return Promise.resolve();
  }
  const silent = Boolean(options.silent) && boardState === "loaded";
  if (!silent) {
    boardState = "loading";
    boardData = null;
  }
  renderLeaderboard();
  return apiRequest(`/leaderboard?range=${boardRange}`)
    .then((data) => {
      if (requestId !== boardRequestId) return;
      boardState = "loaded";
      boardData = data;
      renderLeaderboard();
    })
    .catch((err) => {
      if (requestId !== boardRequestId) return;
      if (err && err.code === "unauthorized") {
        handleUnauthorized();
        return;
      }
      if (silent) return; // keep showing the last good board
      boardState = "error";
      boardErrorKey =
        err && (err.code === "network" || err.code === "no_fetch")
          ? "leaderboard.error"
          : "leaderboard.errorServer";
      boardData = null;
      renderLeaderboard();
    });
}

function renderLeaderboard() {
  if (!boardListEl) return;
  boardTabs.forEach((btn) => {
    const active = btn.dataset.boardRange === boardRange;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  boardListEl.replaceChildren();

  if (boardState === "loading") {
    boardListEl.append(boardMessage(t("leaderboard.loading")));
  } else if (boardState === "error") {
    const wrap = document.createElement("div");
    wrap.className = "board-message";
    const p = document.createElement("p");
    p.textContent = t(boardErrorKey);
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "board-retry";
    retry.textContent = t("leaderboard.retry");
    retry.addEventListener("click", () => loadLeaderboard(boardRange));
    wrap.append(p, retry);
    boardListEl.append(wrap);
  } else if (boardState === "loaded" && boardData) {
    const top = Array.isArray(boardData.top) ? boardData.top : [];
    if (top.length === 0) {
      boardListEl.append(boardMessage(t("leaderboard.empty")));
    } else {
      const rows = document.createElement("ol");
      rows.className = "board-rows";
      top.forEach((row, index) => {
        const li = document.createElement("li");
        li.className = "board-row";
        const rank = document.createElement("span");
        rank.className = "board-rank";
        rank.textContent = String(index + 1);
        const player = document.createElement("span");
        player.className = "board-player" + (row.name ? "" : " is-anonymous");
        player.textContent = row.name || t("leaderboard.anonymous");
        const meta = document.createElement("span");
        meta.className = "board-meta";
        const minutes = document.createElement("span");
        minutes.textContent = `${row.minutes} ${t("leaderboard.minShort")}`;
        meta.append(minutes);
        if (row.streak > 0) {
          const streak = document.createElement("span");
          streak.className = "board-streak";
          streak.textContent = `🔥 ${row.streak}`;
          streak.title = t("leaderboard.streakTitle");
          meta.append(streak);
        }
        li.append(rank, player, meta);
        rows.append(li);
      });
      boardListEl.append(rows);
    }
  }

  if (boardMeEl) {
    let meText = "";
    if (boardState === "loaded" && boardData && isLoggedIn()) {
      meText =
        boardData.me && boardData.me.rank
          ? t("leaderboard.yourRank", { rank: boardData.me.rank, minutes: boardData.me.minutes })
          : t("leaderboard.unranked");
    }
    boardMeEl.textContent = meText;
    boardMeEl.hidden = !meText;
  }
}

// ---- Settings menu ----
// Everything that changes how the app looks or behaves lives in one menu list:
// language, character, appearance, calm sounds, timer lengths and data.

function syncResetButton() {
  if (!resetDataBtn) return;
  resetDataBtn.textContent = t(menuResetArmed ? "menu.resetConfirm" : "menu.reset");
  resetDataBtn.classList.toggle("is-armed", menuResetArmed);
  resetDataBtn.dataset.armed = String(menuResetArmed);
}

function disarmResetButton() {
  if (menuResetTimer) clearTimeout(menuResetTimer);
  menuResetTimer = null;
  menuResetArmed = false;
  syncResetButton();
}

function openMenu() {
  if (!appMenu) return;
  // The menu never opens on top of a gate or the onboarding picker.
  if (hasBlockingOverlay()) return;
  appMenu.hidden = false;
  document.body.classList.add("is-menu-open");
  if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
  disarmResetButton();
  renderAccountUI();
  syncModalState();
  if (menuCloseBtn) menuCloseBtn.focus();
  loadLeaderboard(boardRange);
  flushPendingSessions();
  if (isLoggedIn()) verifyAuth();
}

function closeMenu() {
  if (!appMenu || appMenu.hidden) return;
  appMenu.hidden = true;
  document.body.classList.remove("is-menu-open");
  if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
  disarmResetButton();
  resetAccountForms();
  renderAccountUI();
  syncModalState();
  if (menuOpenBtn && !hasBlockingOverlay()) menuOpenBtn.focus();
}

// Reset everything on this device: clear saved tasks, farm, settings and timer
// and return to the very first screen (language gate + onboarding step 1).
function resetEverything() {
  cancelPendingEditBlur();
  editDeletePointer = false;
  // Invalidate the login token on the server too (best effort: offline reset
  // still clears everything locally).
  if (auth.token) {
    apiRequest("/auth/logout", { method: "POST", token: auth.token }).catch(() => {});
  }
  stopTimer();
  hideTimerNotice();
  stopAmbient();
  clearHarvestFx();
  if (waterFxTimer) {
    clearTimeout(waterFxTimer);
    waterFxTimer = null;
  }
  if (farmGardenEl) farmGardenEl.classList.remove("is-watering");
  if (farmWaterBtn) farmWaterBtn.classList.remove("is-watering");
  try {
    [STORAGE_KEY, FARM_KEY, SETTINGS_KEY, TIMER_KEY, RETURNING_KEY, "lazy-list-profile", CLOCK_KEY].forEach((k) =>
      localStorage.removeItem(k)
    );
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(INTRO_SEEN_PREFIX)) localStorage.removeItem(key);
    });
  } catch {
    // ignore storage errors
  }
  // Forget the previous trusted clock anchor on a full reset. The next login
  // syncs it to server time again.
  trustedClock.base = Date.now();
  trustedClock.highWater = trustedClock.base;
  trustedClock.lastMono = monoNow();
  trustedClock.persistedAtMono = trustedClock.lastMono;
  trustedClock.verified = false;
  authMode = "signup";
  setAuthNotice("");
  clearAuthState(); // wipes the saved login (AUTH_KEY) + leaderboard state
  if (authUsernameInput) authUsernameInput.value = "";
  if (authPasswordInput) authPasswordInput.value = "";
  if (authConfirmInput) authConfirmInput.value = "";
  if (authUsernameInput) authUsernameInput.removeAttribute("aria-invalid");
  if (authPasswordInput) authPasswordInput.removeAttribute("aria-invalid");
  if (authConfirmInput) authConfirmInput.removeAttribute("aria-invalid");
  boardRange = "week";
  tasks = [];
  farm = loadFarm();
  settings = loadSettings();
  currentTopic = "today";
  todayFilter = "active";
  taskErrorKey = null;
  editingId = null;
  timerMode = "focus";
  timerEndAt = null;
  focusSessionMinutes = null;
  remainingSeconds = getTimerMinutes("focus") * 60;
  closeMenu();
  applyTimerModeUI();
  saveTimerState();
  applyLanguage("en");
  languageGate.hidden = false;
  renderAuthGate();
  showOnboardingStep(1);
}

// ---- Rendering: tasks ----

// Tasks are split into three topics:
//   Today    = due today (or created today with no date) -> Active / Done sub-topics
//   Upcoming = not done yet and scheduled for a future day
//   Delayed  = not done and the day it belonged to has already passed
// Done tasks (from any day) always live under Today -> Done.
function getTaskBuckets(today = todayString()) {
  const delayed = [];
  const upcoming = [];
  const todayActive = [];
  const done = [];
  for (const task of tasks) {
    if (task.done) {
      done.push(task);
      continue;
    }
    const day = taskDay(task);
    if (day < today) delayed.push(task);
    else if (day > today) upcoming.push(task);
    else todayActive.push(task);
  }
  // Sort copies (never mutate `tasks`): soonest date first
  const byDay = (a, b) => taskDay(a).localeCompare(taskDay(b));
  return {
    todayActive,
    done,
    upcoming: [...upcoming].sort(byDay),
    delayed: [...delayed].sort(byDay),
  };
}

function createTaskElement(task, bucket = "today") {
  const li = document.createElement("li");
  li.className = "task-item" + (task.done ? " is-done" : "");
  li.dataset.id = task.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", t("a11y.markDone"));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", t("a11y.deleteTask"));
  deleteBtn.textContent = "×";

  // Edit mode: show a text field instead of the task text
  if (task.id === editingId) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.text;
    editInput.maxLength = 120;
    editInput.setAttribute("aria-label", t("a11y.editTask"));

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        commitEdit(task.id, editInput.value);
      } else if (event.key === "Escape") {
        cancelEdit();
      }
    });
    // Clicking outside the field also saves. The save is deferred by a tick,
    // and skipped when the pointer went to the delete button, so deleting a
    // task while editing it works on the first click.
    editInput.addEventListener("blur", (event) => {
      const related = event.relatedTarget;
      if (editDeletePointer || (related && related.closest && related.closest(".delete-btn"))) return;
      cancelPendingEditBlur();
      const id = task.id;
      const value = editInput.value;
      editBlurTimer = setTimeout(() => {
        editBlurTimer = null;
        commitEdit(id, value);
      }, 0);
    });
    const holdDelete = () => {
      editDeletePointer = true;
      cancelPendingEditBlur();
    };
    deleteBtn.addEventListener("pointerdown", holdDelete);
    deleteBtn.addEventListener("mousedown", holdDelete);

    li.append(checkbox, editInput, deleteBtn);
    return li;
  }

  const body = document.createElement("div");
  body.className = "task-body";

  const span = document.createElement("span");
  span.className = "task-text";
  span.textContent = task.text; // textContent keeps user input safe (no HTML injection)
  body.append(span);

  // Date badge: every Delayed task shows the day it was meant for, Upcoming
  // tasks show their chosen date, and Today tasks only show "Due today".
  const meta = document.createElement("span");
  meta.className = "task-meta";
  if (bucket === "delayed") {
    meta.classList.add("is-overdue");
    meta.textContent = t("meta.overdue", { date: formatDue(taskDay(task)) });
    body.append(meta);
  } else if (bucket === "upcoming") {
    meta.textContent = t("meta.due", { date: formatDue(taskDay(task)) });
    body.append(meta);
  } else if (bucket === "today" && task.due) {
    meta.classList.add("is-today");
    meta.textContent = t("meta.dueToday");
    body.append(meta);
  } else if (bucket === "done" && task.due) {
    meta.textContent = t("meta.due", { date: formatDue(task.due) });
    body.append(meta);
  }

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "edit-btn";
  editBtn.setAttribute("aria-label", t("a11y.editTask"));
  editBtn.textContent = t("task.edit");

  li.append(checkbox, body, editBtn, deleteBtn);
  return li;
}

function render() {
  const today = todayString();
  lastRenderedDay = today;
  const buckets = getTaskBuckets(today);

  // Pick what the current topic (and Today sub-topic) shows
  let visible;
  let emptyKey;
  let bucket;
  if (currentTopic === "upcoming") {
    visible = buckets.upcoming;
    emptyKey = "empty.upcoming";
    bucket = "upcoming";
  } else if (currentTopic === "delayed") {
    visible = buckets.delayed;
    emptyKey = "empty.delayed";
    bucket = "delayed";
  } else if (todayFilter === "done") {
    visible = buckets.done;
    emptyKey = "empty.done";
    bucket = "done";
  } else {
    visible = buckets.todayActive;
    emptyKey = tasks.length === 0 ? "empty.initial" : "empty.active";
    bucket = "today";
  }

  // Rebuild the list from scratch
  list.replaceChildren(...visible.map((task) => createTaskElement(task, bucket)));

  // Empty-state message
  if (visible.length === 0) {
    emptyMessage.textContent = t(emptyKey);
    emptyMessage.classList.remove("is-hidden");
  } else {
    emptyMessage.classList.add("is-hidden");
  }

  // Topic tabs + their counters
  const counts = {
    today: buckets.todayActive.length,
    "today-active": buckets.todayActive.length,
    "today-done": buckets.done.length,
    upcoming: buckets.upcoming.length,
    delayed: buckets.delayed.length,
  };
  tabCountEls.forEach((el) => {
    el.textContent = String(counts[el.dataset.tabCount] ?? 0);
  });

  topicButtons.forEach((btn) => {
    const active = btn.dataset.topic === currentTopic;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  // Active / Done sub-tabs only exist inside Today
  todayTabs.hidden = currentTopic !== "today";
  todayTabButtons.forEach((btn) => {
    const active = btn.dataset.todayFilter === todayFilter;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  // The date field only appears in Upcoming, where it is required
  const showDate = currentTopic === "upcoming";
  dueInput.hidden = !showDate;
  if (showDate) dueInput.min = tomorrowString();
  else dueInput.value = "";
  if (taskErrorKey) taskError.textContent = t(taskErrorKey);
  input.placeholder = t(
    currentTopic === "upcoming"
      ? "tasks.placeholderUpcoming"
      : currentTopic === "delayed"
        ? "tasks.placeholderDelayed"
        : "tasks.placeholder"
  );

  // Footer counter
  const doneCount = buckets.done.length;
  countEl.textContent = t("count.done", { done: doneCount, total: tasks.length });

  // "Clear completed" only makes sense when something is completed
  clearBtn.hidden = doneCount === 0;
}

// ---- Events: tasks ----

function showTaskError(key) {
  taskErrorKey = key;
  taskError.textContent = t(key);
  taskError.hidden = false;
  dueInput.setAttribute("aria-invalid", "true");
}

function hideTaskError() {
  taskErrorKey = null;
  taskError.hidden = true;
  taskError.textContent = "";
  dueInput.removeAttribute("aria-invalid");
}

// Add a task (button click or Enter key both submit the form)
form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  // Only Upcoming asks for a date — and it cannot be added without a future one
  let due = null;
  if (currentTopic === "upcoming") {
    due = dueInput.value;
    if (!due) {
      showTaskError("tasks.dateRequired");
      dueInput.focus();
      return;
    }
    if (due <= todayString()) {
      showTaskError("tasks.dateFuture");
      dueInput.focus();
      return;
    }
  }

  hideTaskError();
  // New tasks are always "today" tasks unless added from Upcoming. Jump to
  // Today > Active so the new task is visible (even when adding from Delayed
  // or while Today > Done is open).
  if (currentTopic === "delayed") currentTopic = "today";
  if (currentTopic === "today") todayFilter = "active";

  addTask(text, due);
  input.value = "";
  dueInput.value = "";
  input.focus();
});

// The error disappears as soon as a date is picked
dueInput.addEventListener("input", hideTaskError);
dueInput.addEventListener("change", hideTaskError);

function handleListChange(event) {
  if (event.target.matches('input[type="checkbox"]')) {
    const id = event.target.closest(".task-item").dataset.id;
    toggleTask(id);
  }
}

// Toggle or delete — one listener on the list handles every task (event delegation)
list.addEventListener("change", handleListChange);

list.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest(".delete-btn");
  if (deleteBtn) {
    deleteTask(deleteBtn.closest(".task-item").dataset.id);
    return;
  }
  const editBtn = event.target.closest(".edit-btn");
  if (editBtn) {
    startEdit(editBtn.closest(".task-item").dataset.id);
  }
});

// Clicking the task text also toggles it
list.addEventListener("click", (event) => {
  const textEl = event.target.closest(".task-text");
  if (textEl) {
    toggleTask(textEl.closest(".task-item").dataset.id);
  }
});

// Double-clicking the task text edits it
list.addEventListener("dblclick", (event) => {
  const textEl = event.target.closest(".task-text");
  if (textEl) {
    startEdit(textEl.closest(".task-item").dataset.id);
  }
});

// Main topics: Today / Upcoming / Delayed
topicButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (currentTopic === btn.dataset.topic) return;
    currentTopic = btn.dataset.topic;
    hideTaskError();
    dueInput.value = "";
    render();
  });
});

// Sub-topics inside Today: Active / Done
todayTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    todayFilter = btn.dataset.todayFilter;
    render();
  });
});

// Clear completed
clearBtn.addEventListener("click", clearCompleted);

// ---- Events: characters ----
// Both the onboarding cards and the farm-header switch share the same handler.
characterChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const choice = btn.dataset.characterChoice;
    if (!CHARACTERS.includes(choice) || farm.character === choice) return;
    farm.character = choice;
    saveFarm();
    renderCharacter();
  });
});

// ---- Events: onboarding ----

farmNameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = farmNameInput.value.trim();
  // An empty name means "use the localized My Farm default", so it can keep
  // following the language if the visitor switches later.
  farm.name = isDefaultFarmName(name) ? "" : name;
  farm.onboardingStep = 2;
  saveFarm();
  showOnboardingStep(2);
});

soundChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    farm.sound = btn.dataset.sound;
    farm.soundOn = true;
    saveFarm();

    syncOnboardingSoundUI();
    startAmbient(farm.sound); // preview the sound right away
  });
});

soundContinueBtn.addEventListener("click", () => {
  if (!farm.sound) return;
  farm.onboardingStep = 3;
  saveFarm();
  showOnboardingStep(3);
});

introDoneBtn.addEventListener("click", () => {
  farm.onboarded = true;
  farm.onboardingStep = 1;
  saveFarm();
  onboardingEl.hidden = true;
  renderFarm();
  syncModalState();
  input.focus();
});

// ---- Events: farm sound controls ----

songBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    farm.sound = btn.dataset.sound;
    farm.soundOn = true;
    saveFarm();
    startAmbient(farm.sound);
  });
});

soundToggle.addEventListener("click", () => {
  if (ambient) {
    farm.soundOn = false;
    saveFarm();
    stopAmbient();
  } else {
    if (!farm.sound) farm.sound = "rain";
    farm.soundOn = true;
    saveFarm();
    startAmbient(farm.sound);
  }
});

// ---- Events: study timer ----

timerToggle.addEventListener("click", () => {
  hideTimerNotice();
  if (timerId) pauseTimer();
  else startTimer();
});

timerReset.addEventListener("click", () => {
  setTimerMode(timerMode);
});

if (timerNoticeClose) timerNoticeClose.addEventListener("click", hideTimerNotice);

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    // Clicking the mode that is already active must not stop or reset the timer
    if (btn.dataset.mode === timerMode) return;
    setTimerMode(btn.dataset.mode);
  });
});

// Custom timer lengths ("change" fires on Enter, blur, or spinner arrows)
focusMinutesInput.addEventListener("change", () => handleDurationChange("focus"));
breakMinutesInput.addEventListener("change", () => handleDurationChange("break"));

// Scrolling the page while the mouse is over a number field can change its
// value by accident (and then reset the timer). Blur the field instead.
[focusMinutesInput, breakMinutesInput].forEach((field) => {
  field.addEventListener(
    "wheel",
    (event) => {
      if (document.activeElement === field) {
        event.preventDefault();
        field.blur();
      }
    },
    { passive: false }
  );
});

// ---- Events: day / night appearance ----

themeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    settings.themeMode = btn.dataset.themeMode;
    saveSettings();
    applyTheme();
  });
});

// ---- Events: settings menu ----

if (menuOpenBtn) menuOpenBtn.addEventListener("click", openMenu);
if (menuCloseBtn) menuCloseBtn.addEventListener("click", closeMenu);
if (appMenu) {
  appMenu.addEventListener("click", (event) => {
    if (event.target.closest("[data-menu-close]") || event.target === appMenu) closeMenu();
  });
  // Clicking a language or character choice keeps the menu open while the
  // whole app (including the menu itself) updates behind it.
}
// ---- Events: intro video ----
if (introVideoEl) {
  introVideoEl.addEventListener("loadedmetadata", () => {
    if (!introVideoGate || introVideoGate.hidden || !introSourceLang) return;
    introLoaded = true;
    introError = false;
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("playing", () => {
    if (!introVideoGate || introVideoGate.hidden) return;
    introError = false;
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("ended", () => {
    if (!introVideoGate || introVideoGate.hidden) return;
    introEnded = true;
    introLoaded = true;
    introError = false;
    updateIntroVideoUI();
  });
  introVideoEl.addEventListener("error", () => {
    if (!introVideoGate || introVideoGate.hidden || !introSourceLang) return;
    // Ignore the abort event produced when the language source is swapped.
    if (introVideoEl.error && introVideoEl.error.code === 1) return;
    introError = true;
    introLoaded = false;
    introEnded = false;
    updateIntroVideoUI();
  });
}
if (introVideoContinueBtn) {
  introVideoContinueBtn.addEventListener("click", handleIntroVideoContinue);
}
if (introVideoRetryBtn) {
  introVideoRetryBtn.addEventListener("click", retryIntroVideo);
}
if (introReplayBtn) {
  introReplayBtn.addEventListener("click", () => {
    if (!isLoggedIn()) return;
    closeMenu();
    openIntroVideoGate(true);
  });
}
if (introVideoGate) {
  introVideoGate.addEventListener("click", (event) => {
    if (event.target === introVideoGate && introReplay) closeIntroReplay();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && introVideoGate && !introVideoGate.hidden) {
    if (introReplay) {
      event.preventDefault();
      closeIntroReplay();
    }
    return;
  }
  if (event.key === "Escape" && appMenu && !appMenu.hidden) {
    closeMenu();
    return;
  }
  if (event.key !== "Tab") return;
  // Keep keyboard focus inside the open gate / onboarding / menu.
  const active = activeOverlay();
  if (!active) return;
  const items = focusableIn(active);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const current = document.activeElement;
  if (!active.contains(current) || !items.includes(current)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && current === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && current === last) {
    event.preventDefault();
    first.focus();
  }
});

document.addEventListener("focusin", (event) => {
  const active = activeOverlay();
  if (!active) return;
  if (event.target instanceof Node && active.contains(event.target)) return;
  const first = focusableIn(active)[0];
  if (first) first.focus();
});

// Let go of the "pressing delete while editing" guard when the pointer is released.
["pointerup", "pointercancel", "mouseup"].forEach((type) => {
  window.addEventListener(
    type,
    () => {
      if (editDeletePointer) editDeletePointer = false;
    },
    true
  );
});
if (resetDataBtn) {
  resetDataBtn.addEventListener("click", () => {
    if (!menuResetArmed) {
      menuResetArmed = true;
      syncResetButton();
      if (menuResetTimer) clearTimeout(menuResetTimer);
      menuResetTimer = setTimeout(disarmResetButton, 4000);
      return;
    }
    disarmResetButton();
    resetEverything();
  });
}

// ---- Events: leaderboard ----

boardTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    loadLeaderboard(btn.dataset.boardRange);
  });
});

authTabs.forEach((btn) => {
  btn.addEventListener("click", () => {
    setAuthMode(btn.dataset.authMode);
  });
});

if (authForm) {
  authForm.addEventListener("submit", (event) => {
    event.preventDefault();
    handleAuthSubmit();
  });
}

[authUsernameInput, authPasswordInput, authConfirmInput].forEach((field) => {
  if (!field) return;
  field.addEventListener("input", () => {
    field.removeAttribute("aria-invalid");
    if (field === authPasswordInput && authConfirmInput) {
      authConfirmInput.removeAttribute("aria-invalid");
    }
    if (authErrorKey) setAuthError("");
    if (authNoticeKey) setAuthNotice("");
  });
});

if (authPasswordToggle) {
  authPasswordToggle.addEventListener("click", () => {
    setPasswordVisible(!authPasswordVisible);
  });
}

if (authLogoutBtn) {
  authLogoutBtn.addEventListener("click", logout);
}
if (authLogoutOthersBtn) {
  authLogoutOthersBtn.addEventListener("click", logoutOtherDevices);
}
if (changePasswordForm) {
  changePasswordForm.addEventListener("submit", handleChangePasswordSubmit);
}
if (deleteAccountForm) {
  deleteAccountForm.addEventListener("submit", handleDeleteAccountSubmit);
}
[currentPasswordInput, newPasswordInput, confirmNewPasswordInput].forEach((input) => {
  if (!input) return;
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    if (changePasswordMessage) setChangePasswordMessage("");
  });
});
if (deleteAccountPasswordInput) {
  deleteAccountPasswordInput.addEventListener("input", () => {
    deleteAccountPasswordInput.removeAttribute("aria-invalid");
    if (deleteAccountMessage) setDeleteAccountMessage("");
  });
}

window.addEventListener("online", () => {
  syncOnlineStatus();
  syncServerClock(true);
  flushPendingSessions();
  if (isLoggedIn()) verifyAuth();
  if (appMenu && !appMenu.hidden) loadLeaderboard(boardRange, { silent: true });
});
window.addEventListener("offline", syncOnlineStatus);

// ---- Events: language ----

// Top-bar switch: changes the language at any time and saves the choice
langButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.lang === settings.lang) return;
    settings.lang = btn.dataset.lang;
    saveSettings();
    applyLanguage(settings.lang);
  });
});

// First-visit gate: the page waits until the visitor picks a language
gateButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    settings.lang = btn.dataset.gateLang;
    saveSettings();
    applyLanguage(settings.lang);
    languageGate.hidden = true;
    renderAuthGate();
    if (authGate && !authGate.hidden) {
      if (authUsernameInput) authUsernameInput.focus();
    } else if (introVideoGate && !introVideoGate.hidden) {
      // The intro gate's own focus lock moves focus to the video.
    } else if (!farm.onboarded) farmNameInput.focus();
    else input.focus();
  });
});

// ---- Events: farm pond ----
if (farmWaterBtn) {
  farmWaterBtn.addEventListener("click", waterPlants);
}

// ---- PWA: offline status + service worker updates ----
function syncOnlineStatus() {
  if (!offlineBanner) return;
  const offline = typeof navigator.onLine === "boolean" && !navigator.onLine;
  offlineBanner.hidden = !offline;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.protocol !== "http:") return;

  let hasController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // First install claims an uncontrolled page: remember that it is now
    // controlled but keep the page open. A later update to an already-controlled
    // page reloads once so the new version applies.
    if (!hasController) {
      hasController = Boolean(navigator.serviceWorker.controller);
      return;
    }
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  let registration = null;
  let lastUpdateCheck = 0;
  const checkForUpdate = (force) => {
    if (!registration) return;
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - lastUpdateCheck < 5 * 60 * 1000) return;
    lastUpdateCheck = now;
    registration.update().catch(() => {});
  };

  try {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registration = reg;
      })
      .catch(() => {});
  } catch {
    return;
  }
  window.addEventListener("online", () => checkForUpdate(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForUpdate(false);
  });
}

// ---- Start ----
timerProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
paintGuideIcons(); // draw the small plant icons in the onboarding guide
paintCharacterArt(); // draw Milo and Perla in the onboarding picker
restoreTimer(); // bring back the countdown saved in localStorage (if any)
applyLanguage(settings.lang || "en");
// Check the saved login in the background and retry unsent focus sessions.
verifyAuth();
if (!isLoggedIn()) syncServerClock(true);
flushPendingSessions();
syncOnlineStatus();
registerServiceWorker();

// In Auto mode the theme and clock refresh by themselves (e.g. at sunset).
// Re-render the streak too, so a missed day shows up without a reload.
function refreshLiveUI() {
  applyTheme();
  renderStreak();
  // Re-anchor the anti-cheat clock to server time while online (throttled).
  if (!document.hidden) syncServerClock(false);
  // When the day changes, move unfinished tasks from Today into Delayed
  if (todayString() !== lastRenderedDay) render();
}
setInterval(refreshLiveUI, 10000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    persistTrustedClock(true);
    return;
  }
  refreshLiveUI();
  syncServerClock(false);
});
window.addEventListener("pagehide", () => persistTrustedClock(true));

if (!farm.onboarded) {
  showOnboardingStep(onboardingResumeStep());
}
if (!settings.lang) {
  // No saved choice yet: block the page with the language gate
  languageGate.hidden = false;
}
// Without an account the app stays blocked on the account gate.
renderAuthGate();
if (authGate && !authGate.hidden && authUsernameInput) {
  authUsernameInput.focus();
}

if (farm.onboarded && farm.sound && farm.soundOn) {
  // Browsers block audio until the first user gesture, so start the chosen
  // soundscape on the first click or key press after loading the page.
  const startOnFirstGesture = (event) => {
    if (event.target instanceof Element && event.target.closest("#sound-toggle, .song-btn")) return;
    window.removeEventListener("pointerdown", startOnFirstGesture);
    window.removeEventListener("keydown", startOnFirstGesture);
    if (farm.onboarded && farm.sound && farm.soundOn && !ambient) {
      startAmbient(farm.sound);
    }
  };
  window.addEventListener("pointerdown", startOnFirstGesture);
  window.addEventListener("keydown", startOnFirstGesture);
}
