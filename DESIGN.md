# طراحی بازی Elowisp

## ۱. تجربهٔ اصلی

نور جنگل پشت هفت دروازه پراکنده شده است. Elowisp و همراه کوچک شناورش از هر دروازه می‌گذرند، با نور راهی باز می‌کنند و بخشی از جنگل را بیدار می‌کنند. هر دو چشم‌های تیره دارند. همراهِ گرد با کمی تأخیر بالای سر شخصیت حرکت می‌کند. بازیکن فقط شخصیت روی زمین را هدایت می‌کند.

بازی برای مرورگر گوشی در حالت عمودی و افقی طراحی شده و همهٔ متن‌های داخل بازی انگلیسی‌اند. لحظه‌های آرامِ کشف محیط، میان معماها و برخوردهای کوتاه قرار می‌گیرند. هیچ موجودی کشته نمی‌شود. بازی جان، امتیاز، تبلیغات، خرید یا ثبت‌نام اجباری ندارد. هدف برای نخستین تجربهٔ هر مرحله حدود ۵ تا ۸ دقیقه است. این زمان معیار طراحی است و برای اتمام مرحله محدودیت زمانی وجود ندارد.

## ۲. پیشرفت و بازگشت به خانه

در آغاز فقط دروازهٔ `River` روشن است. بازیکن می‌تواند با قدم گذاشتن در دروازه یا انتخاب آن از نقشه وارد مرحله شود. با پایان هر مرحله، مسیر بعدی باز می‌شود. هر مرحله یک گل مخفی دارد. بازیکن می‌تواند بعداً برای یافتن آن برگردد و بدون پیدا کردن گل‌ها هم داستان را تمام کند.

دروازهٔ روشن ابتدای هر مسیر راه بازگشت به خانه است. بازیکن ابتدا باید بیرون محدوده دیده شود و سپس روی زمین به فاصلهٔ کمتر از ۰٫۸ واحد از مرکز طاق برسد. با صدای دروازه و محو شدن کوتاه تصویر، او ۱٫۱۶ واحد جلوی همان دروازه در جنگل ظاهر می‌شود. این بازگشت هیچ مرحله‌ای را باز نمی‌کند. پس از پایان واقعی مرحله هم ورود دوباره به خارج شدن از شعاع ۰٫۷۸ واحدی دروازه و نزدیک شدن مجدد نیاز دارد.

ترتیب، نام، رنگ، محل دروازه و پیام پایان هر مرحله در [فهرست مرحله‌ها](src/levels/catalog.ts) تعریف شده‌اند. شناسه‌های `meadow-1` تا `meadow-7` و شمارهٔ سنگ‌های امن کلیدهای پایدار ذخیره‌اند. عدد صفر نشان‌دهندهٔ نقطهٔ شروع هر مسیر است.

| مرحله | محدودهٔ شمارهٔ سنگ | نشانهٔ محیط | تغییر جنگل پس از بازگشت |
|---|---|---|---|
| ۱. River | ۰ تا ۶ | آب فیروزه‌ای، بید و نیلوفر | شکفتن گل‌های کنار مسیر |
| ۲. Wind | ۰ تا ۷ | علفزار، آسیاب و گرده‌های معلق | جوانه‌ها و ذرات نور |
| ۳. Moth | ۰ تا ۵ | پرتگاه سنگی زیر نور غروب | ماندن شب‌پره در خانه |
| ۴. Glowing Forest | ۰ تا ۴ | قارچ‌های نورانی در جنگل شبانه | روشن شدن بیشهٔ چپ و رویش درخت |
| ۵. Crystal Cave | ۰ تا ۴ | آبشار، بلورهای بنفش و حوضچه | گل‌ها و بلورهای بیشهٔ چپ و جریان آب زیر ریشه‌ها |
| ۶. Frozen Forest | ۰ تا ۵ | کاج‌های برفی و رود یخ‌زده | روشن شدن بیشهٔ راست و رویش گل‌های طلایی |
| ۷. Tree of Life | ۰ تا ۳ | طاق سنگی و درخت کهنسال طلایی | بیداری کامل دو بیشه و رویش درختان مرکزی |

## ۳. حرکت و کنترل

- جوی‌استیک شناور از محل تماس انگشت در نیمهٔ چپ آغاز می‌شود. ناحیهٔ لمس شفاف است. می‌توان هم‌زمان حرکت کرد و با انگشت دوم پرید یا نور را هدایت کرد. لغو تماس و خروج از صفحه ورودی‌ها را پاک می‌کند.
- پیکان برای پرش و ستاره برای تعامل با نور است. وقتی برداشتن نور ممکن باشد، نشان دست ظاهر می‌شود. روی صفحه‌کلید، حرکت با کلیدهای جهت یا `WASD`، پرش با `Space`، تعامل با `E` و توقف با `Escape` است.
- سرعت پایه ۳٫۵ واحد در ثانیه، ارتفاع پرش ۱٫۲ و طول پرش ۲٫۲ واحد است. بازی تا ۰٫۱ ثانیه پس از ترک لبه پرش را می‌پذیرد و ورودی پرش تا ۰٫۱ ثانیه پیش از فرود را به یاد می‌سپارد.
- دوربین مرحله‌ها به شخصیت نزدیک است و در جهت حرکت فضای دید بیشتری می‌دهد. برای پرتاب بلند یا هشدار یورش قوچ، قاب به‌آرامی باز می‌شود تا بازیکن و مقصد را با هم نشان دهد. در مسیرهای مرتفع، ارتفاع زمین زیر پا مبنای حرکت دوربین است. در پرش‌های بلند، دوربین به‌تدریج بالا می‌رود. با پنهان شدن تب، شبیه‌سازی می‌ایستد و ورودی‌ها آزاد می‌شوند.

## ۴. نور، پرتاب و بازیابی

| وضعیت | عمل بازیکن و نتیجه |
|---|---|
| نزدیک نور | ضربهٔ کوتاه تا فاصلهٔ ۱ واحد نور را برمی‌دارد. |
| نور در دست | شخصیت در شعاع ۲ واحد از سایه‌خزک‌ها محافظت می‌شود. با ضربهٔ کوتاه نور را روی زمین می‌گذارد. |
| نور روی زمین | غنچه‌های شعاع ۳ واحد باز می‌شوند و سایه‌خزک‌ها از آن دور می‌مانند. روشن کردن یک سازوکار به جای مشخصی روی زمین نیاز دارد. |
| نور دور از دسترس | وقتی نور روی زمین است، نگه داشتن ستاره به مدت ۰٫۷ ثانیه آن را فرامی‌خواند. تا رها کردن دکمه پرتاب تازه‌ای آغاز نمی‌شود. هنگام تعقیب دزد یا برخورد با شب‌پره، پس گرفتن نور جزئی از برخورد است. |
| پرتاب ناموفق | نور افتاده در آب یا بیرون مسیر پس از ۱ ثانیه خودکار برمی‌گردد. |

برای پرتاب سریع کافی است بازیکن روی یک مقصد در دسترس بزند. ضربه به فضای خالی نور را نمی‌اندازد. با نگه داشتن ستاره بیش از ۰٫۲۵ ثانیه، کمان نقطه‌چین ظاهر می‌شود. کشیدن انگشت جهت را تعیین می‌کند و رها کردن، نور را می‌فرستد. برد آزاد از ۲ تا ۷ واحد است و پس از ۱ ثانیه شارژ به حداکثر می‌رسد. حلقهٔ ستاره‌دار مقصدی را نشان می‌دهد که کمک‌نشانه‌گیری برگزیده است. ضربدر نشانهٔ فرود نامعتبر است. با خاموش کردن `Aim assist`، انتخاب صریح مقصد با لمس همچنان کار می‌کند.

پیش‌نمایش و پرتاب از یک محاسبهٔ فرود استفاده می‌کنند. جهت باد و قدرت پرتاب در لحظهٔ رها کردن اهمیت دارند. کمک‌نشانه‌گیری شرایط باد، شارژ کامل، چرخاندن بلورها یا ترتیب روشن کردن ریشه‌ها را حذف نمی‌کند.

## ۵. خطر و فرصت دوباره

عبور از نقطهٔ مشخصی در دو مرحلهٔ نخست ابر را فعال می‌کند. سایهٔ روی زمین و تغییر صدا ۲ ثانیه پیش از ظاهر شدن سایه‌خزک‌ها هشدار می‌دهند. تاریکی در رودخانه ۹ ثانیه و در دشت باد ۱۰ ثانیه دوام دارد.

| موجود | رفتار و پاسخ |
|---|---|
| سایه‌خزک | با سرعت ۱٫۵ به سوی بازیکن می‌آید. فرود نور روی آن ۳ ثانیه متوقفش می‌کند. |
| دزد نور | نور را می‌قاپد و در مسیری محدود رفت‌وبرگشت می‌کند. با رسیدن به او نور پس گرفته می‌شود. |
| قوچ سنگی | به محل نور نگاه می‌کند و پس از ۱ ثانیه یورش می‌برد. پیش از یورش، لرزش قوچ، گردوخاک و پیکان‌های روی زمین جهت حرکت را نشان می‌دهند. برخورد، بازیکن را کمی عقب می‌راند و ۱ ثانیه مصونیت می‌دهد. قوچ تا هدف پیش می‌رود و وضعیت نور حفظ می‌شود. |
| شب‌پره | هر بار پیش از شیرجه یک حلقه روی زمین می‌گذارد. بازیکن از حلقه دور می‌شود و هنگام استراحت روی پشتش می‌پرد. |

ضربهٔ معمولی با نور در دست، نور را می‌اندازد و ۱ ثانیه فرصت امن می‌دهد. ضربه بدون نور، سقوط یا برخورد با شیرجهٔ شب‌پره بازیکن و نور را به سنگ امن برمی‌گرداند. `Restart from Checkpoint` همین بازگشت را به درخواست بازیکن انجام می‌دهد.

## ۶. مسیرها و گل‌های مخفی

### ۱. رودخانه · River

کنار دروازه جای امنی برای برداشتن و گذاشتن نور هست. غنچه طی ۰٫۳ ثانیه باز می‌شود. بعد از دور شدن نور، ۱٫۵ ثانیه باز می‌ماند و در نیم‌ثانیهٔ آخر هشدار می‌دهد. بازیکن با پرتاب نور به سنگ‌های پیاپی، نیلوفرهای میان آن‌ها را باز می‌کند. سپس نور روی برگ شناور قرار می‌گیرد و برگ از کنار سه غنچه می‌گذرد. نخستین ابر پس از رسیدن به ساحل آخر ظاهر می‌شود. برای یافتن گل باید سنگ کناری را روشن کرد و پشت برگ بزرگ رفت.

### ۲. باد · Wind

در هر چرخهٔ ۴ ثانیه‌ای، باد ۲ ثانیه می‌وزد و پرتاب را تا ۲ واحد جابه‌جا می‌کند. حرکت گیاهان، گرده و پیکان‌های بالای قاب جهت و شدت باد را نشان می‌دهند. برای پرتاب نخست باید از لب ساحل با باد موافق کمک گرفت. پرتاب بعدی در سکون هوا ممکن است. پس از گذر از سایه‌ها، دزد نور را می‌رباید. راز مسیر روی سنگ دوردست است. از کنار نشان خورشید، در اوج باد موافق پرتاب کاملاً شارژشده لازم است.

### ۳. شب‌پره · Moth

بازیکن با نور قوچ را به دیوار ترک‌خورده هدایت می‌کند. دیوار دوم گل را پنهان کرده است. نور روی نوک برگ، برگ را در ۰٫۶۵ ثانیه بالا می‌برد. بازیکن از برگ بالا می‌رود، نور را برمی‌دارد و پیش از برگشتن برگ می‌پرد. پس از برداشتن نور ۱ ثانیه فرصت هست.

در میدان مرتفع، هشدار سه شیرجه به ترتیب ۱٫۲، ۱ و ۰٫۸ ثانیه است. پس از هر شیرجه ۲ ثانیه برای پرش روی پشت شب‌پره فرصت هست. آغاز هر دور یک سنگ امن است. پس از بار سوم شب‌پره آرام می‌شود و بازیکن را تا دروازه می‌برد.

### ۴. جنگل درخشان · Glowing Forest

نور روی کلاهک قارچ و قدم گذاشتن روی آن، بازیکن را تا ارتفاع ۴٫۶ واحد بالا می‌فرستد و نور را به دستش بازمی‌گرداند. پل ریشه‌ها طی ۰٫۵۸ ثانیه رشد می‌کند. با هر بار روشن کردن، حداکثر ۷٫۵ ثانیه فرصت هست. پس از برداشتن نور این فرصت به حداکثر ۳٫۳۵ ثانیه می‌رسد. اگر پل خاموش شود، می‌توان نور را فراخواند و دوباره روی حلقه گذاشت.

قارچ کناری، راه رسیدن به گل روی سکوی مرتفع را باز می‌کند. بیدار کردن روح خوابیده گذرگاهی پایدار تا ساحل پایین‌تر می‌سازد. در پایان، پرش قارچی و عبور از پل موقت در دو ارتفاع ترکیب می‌شوند.

### ۵. غار بلور · Crystal Cave

نور روی حلقهٔ طلایی، پرتو را روشن می‌کند. بازیکن در نزدیکی بلور با لمس آن یا یک فشار کوتاه روی دکمهٔ تعامل، جهت بازتاب را ۹۰ درجه می‌چرخاند. هر پرتو به نخستین مانع روی یکی از چهار جهت اصلی می‌رسد. بازگشت به بلوری که پرتو از آن گذشته، مسیر را متوقف می‌کند تا بازیکن زاویه را اصلاح کند.

چهار مدار به ترتیب یک تا چهار بلور دارند. پرتو باید از تمام بلورهای هر مدار بگذرد و به گیرنده برسد. پس از حل، پل باز می‌ماند و نور را می‌توان پس گرفت. در مدار دوم می‌توان ابتدا پرتو را به محفظهٔ کناری فرستاد و گل را از سکوی پشت آن برداشت.

### ۶. جنگل یخ‌زده · Frozen Forest

دیوار نخست در مکانی امن قرار دارد. نور باید ۱٫۱۲ ثانیه کنار یخ بماند تا دیوار آب شود. پس از برداشتن نور، ۲٫۶۵ ثانیه تا شروع یخ زدن دوباره فرصت هست. وقتی بازیکن در محل دیوار است یا پشت آبشار مخفی رفته، شمارش معکوس متوقف می‌شود. کف‌های یخی حرکت را با کمی لغزش ادامه می‌دهند.

آبشار فرعی گل را پنهان می‌کند. ادامهٔ مسیر زمان‌بندی عبور از یخ، پرش قارچی و پل ریشه‌ها را ترکیب می‌کند. در بخش آخر یک حلقه هم یخ را آب می‌کند و هم راه رشد پل را باز می‌کند.

### ۷. درخت زندگی · Tree of Life

سه ریشه به ترتیب با عبور از پل گیاهی، هدایت پرتو از دو بلور و رساندن نور به ریشه‌های درهم کنار پل آخر بیدار می‌شوند. ریشه‌های سوم پس از ۱٫۱۲ ثانیه نورگیری در ۰٫۵۸ ثانیه کنار می‌روند. مسیر تا رسیدن به ساحل امن زیر پای بازیکن می‌ماند. پس از هر بخش، رسیدن به سنگ امن با نور در دست پیشرفت آن ریشه را تثبیت می‌کند. قارچ فرعیِ نزدیک تاج درخت بازیکن را به آخرین گل می‌رساند.

با بیداری هر سه ریشه، نگه داشتن نور روی قلب درخت به مدت ۱٫۷ ثانیه مرحله را تمام می‌کند. بازی پیش از آغاز صحنهٔ پایانی پیشرفت را ذخیره می‌کند. ذرات نور از ریشه‌ها به شاخه‌ها می‌روند و دوربین به سوی تاج بالا می‌آید. این نما ۱۵ ثانیه است و با `Skip`، `Escape`، `Enter` یا `Space` رد می‌شود. با کاهش حرکت یا جلوه‌ها، نمای کوتاه ۲٫۶ ثانیه‌ای جای آن را می‌گیرد. سپس بازیکن در جنگل بیدارشده آزادانه به کاشت و بازدید از مسیرها ادامه می‌دهد.

## ۷. خانه و کاشت

قاب آغازین از [فریم صفر](reference/frame-00s.png) و [فریم شش](reference/frame-06s.png) پیروی می‌کند. دروازهٔ سنگی و مسیر روشن در سمت راست، قارچ بزرگ صورتی در سمت چپ و برگ‌های گرد و آسمان تیره عمق تصویر را می‌سازند. گردش آرام دوربین ۱۲ ثانیه طول می‌کشد. شروع عادی در ثانیهٔ ۴٫۲ این گردش است تا مسیر میان برگ‌ها دیده شود. جنگل پس از بیداری هم شب می‌ماند.

سه دروازه در فضای مرکزی قرار دارند. مسیر چپ به جنگل درخشان و غار بلور و مسیر راست به جنگل یخ‌زده و درخت زندگی می‌رسد. قطب‌نما فاصله و جهت را نشان می‌دهد. در نقشه، قفل، وضعیت دسترسی، پایان مرحله و گل کشف‌شده با نشان و نوشته مشخص‌اند. دروازه‌های اصلی به کاشت گل وابسته نیستند.

دو قارچ، دو برگ و سه فانوس جای کاشت‌اند. از روی زمین سفت و در فاصلهٔ کمتر از ۱ واحد با دکمهٔ نور می‌توان نخستین گل آزاد را کاشت یا گل کاشته‌شده را برداشت. با نخستین کاشت، درخشش جای گل ماندگار می‌شود. تا وقتی گل در جای خود است قارچ بازیکن را به بلندی پنهان می‌رساند، برگ پلی به جزیرهٔ کوچک می‌سازد و فانوس درخشش بیشتری دارد. روی پل نمی‌توان گلِ پشتیبانش را برداشت.

پس از پایان داستان، نزدیک شدن به جایگاهی که قبلاً بیدار شده گل‌های کوچکی را دور آن باز می‌کند. الوویسپ و همراهش واکنش کوتاهی دارند. این دیدار حتی پس از برداشتن گل تکرار می‌شود و پیشرفت تازه‌ای ذخیره نمی‌کند.

## ۸. آموزش، منو و دسترس‌پذیری

- پس از نمای آغازین ۱٫۸ ثانیه‌ای، `Start` و `Continue with Code` ظاهر می‌شوند. یک لمس یا کلید، نمایش عنوان را جلو می‌اندازد. منوی توقف امکان ادامه، شروع دوباره از سنگ امن، تنظیم صدا، دیدن کد بازیابی و بازگشت از مرحله به جنگل را می‌دهد.
- با هر ۲ اشتباه یا ۲۶ ثانیه ماندن در یک بخش، راهنما یک گام جلو می‌رود. نخست ستاره، سپس جهت یا عمل پیشنهادی و سرانجام دکمهٔ `?` برای توضیح کوتاه ظاهر می‌شود. رسیدن به سنگ امن بعدی این روند را از نو آغاز می‌کند. خاموش کردن `Hints` هشدار خطر را پنهان نمی‌کند.
- در `Settings` اندازهٔ دکمه‌ها بین ۵۶ تا ۸۸ پیکسل CSS، تنظیم فاصله از لبه بین ۰ تا ۳۲ پیکسل، شفافیت بین ۴۰ تا ۱۰۰ درصد و حساسیت جوی‌استیک بین ۵۰ تا ۱۵۰ درصد است. جابه‌جایی سمت کنترل‌ها، کمک‌نشانه‌گیری، راهنما، کاهش حرکت و کاهش جلوه‌ها مستقل‌اند. تنظیمات در `elowisp.settings.v1` روی همان دستگاه می‌مانند.

## ۹. تصویر و صدا

سه‌بعدی بودن جهان با میدان دید ثابت روی ضلع کوتاه، هدف ۳۶۰ تا ۱۰۸۰ پیکسل داخلی در این ضلع، اولویت بزرگ‌نمایی صحیح و سایه‌های پله‌ای حفظ می‌شود. بافت‌های ریز، هاله‌ها و محو شدن برگ‌های جلوی شخصیت از الگوی ۴×۴ استفاده می‌کنند. برای حالت تاریک و روشن هر مدل، روشنایی همان هندسه تغییر می‌کند. شکل‌گیری درخت‌ها، سنگ‌ها و پوشش گیاهی در [کتابخانهٔ محیط‌ها](src/render/biomes) با بذر ثابت تکرارپذیر است.

در جنگل قابل بازی، دو کرانهٔ خزه‌پوش، ریشه‌ها، برکه و برگ‌های نزدیک، پایین تصویر را پر می‌کنند. برای شخصیت و همراهش جداگانه عمق هر قطعه از محیط با عمق آن‌ها مقایسه می‌شود. تنها بخش جلویی که روی آن‌ها می‌افتد با الگوی پیکسلی محو می‌شود. قاب آغازین بازی همان گردش قبلی را حفظ می‌کند.

کیفیت `Auto` از فاصلهٔ فریم‌ها برای تنظیم جزئیات تزئینی استفاده می‌کند. بازیکن می‌تواند `Low`، `Medium`، `High` یا `Ultra` را دستی انتخاب کند. شبیه‌سازی با گام ثابت ۱/۶۰ ثانیه انجام می‌شود. مرز سکوها، زمان معماها و وضعیت ذخیره از کیفیت نمایش مستقل‌اند.

صدا با Web Audio پس از اولین تعامل کاربر آغاز می‌شود. صدای آب و پرندگان، شدت باد، آواز دور در غروب، حشرات شبانه، پژواک قطره‌ها در غار، لرزش یخ و طنین درخت هویت صوتی هفت مسیر را می‌سازند. پرش، فرود، پرتاب، روشن شدن سازوکارها، رسیدن به سنگ امن و پایان مرحله نشانهٔ صوتی دارند. صدای اصلی، موسیقی، جلوه‌ها و قطع صدا جداگانه قابل تنظیم‌اند.

## ۱۰. قرارداد ذخیره و بازیابی

- بازی در سنگ امن، پایان مرحله و تغییر کاشت ذخیره می‌شود. گل تازه در نخستین فرصت ثبت می‌شود که می‌تواند رسیدن به سنگ امن بعدی، پایان مرحله یا بازگشت به جنگل از دروازهٔ ورودی یا منوی توقف باشد. بازدید دوباره از مرحلهٔ قبلی سنگ امن مرحلهٔ جلوتر را پاک نمی‌کند.
- در قالب `v: 1` مقدار `unlockedLevel` از ۱ آغاز می‌شود. مقدار ۴ در ذخیرهٔ قدیمی، جنگل درخشان را باز می‌کند. مقدار ۸ نشانهٔ اتمام هر هفت مرحله است. `flowers` گل‌های پیداشده، `planted` مکان فعلی آن‌ها و `awakened` تمام جایگاه‌هایی را نگه می‌دارد که تاکنون گل داشته‌اند.
- مرورگر، ذخیرهٔ قدیمی `elowisp.v1` را به `elowisp.v2` وارد می‌کند و نسخهٔ قبلی را نگه می‌دارد. هنگام قطع ارتباط، تغییرات در صف محلی می‌مانند. کد بازیابی ۱۲ نویسه‌ای خصوصی است. بازیابی موفق توکن تازه می‌دهد و مرحله‌های قبلی را حفظ می‌کند.
- درخواست‌های نسخهٔ هفت‌مرحله‌ای سرآیند `X-Elowisp-Catalog: 7` دارند. Worker برای نسخهٔ قدیمی فقط سه مرحله و چهار جایگاه اصلی را می‌فرستد. هنگام نوشتن از نسخهٔ قدیمی، پیشرفت و کاشت‌های پنهان محفوظ می‌مانند. اگر گل یا جایگاه اشغال شده باشد، نسخهٔ ناسازگار پاسخ ۴۰۹ می‌گیرد.
- در تعارض شمارهٔ بازبینی، مرورگر پیشرفت دورتر و اجتماع گل‌ها و جایگاه‌های بیدارشده را نگه می‌دارد. زمان `plantedAt` آرایش تازه‌تر را مشخص می‌کند. طرح جدول‌های D1 برای افزودن مراحل تغییر نمی‌کند.

قواعد عددی بازی در [تنظیمات شبیه‌سازی](src/game/tuning.ts)، منطق تعامل در [معماها](src/game/puzzle.ts) و وضعیت ذخیره در [اعتبارسنجی و ادغام](src/game/save.ts) نگهداری می‌شوند.

## Beyond the Tree of Life

The original seven routes keep their existing input and simulation. Subsequent routes share a single active companion and light. Perches are permanent, visibly marked surfaces. Stay transfers the star and Come calls the spirit across the world. Its flight takes simulation time. The light circle follows the actual carrier. A distant or falling player never loses the star. Three stone indices per gate represent introduction, practice and combination. The garden still awakens after the seventh clear.

Still Marsh uses cool reeds and drifting mist. Its lilies stay above water for three seconds after losing power. The marked short return path hands power to the next row. A second perch behind the bank reveals the reed flower. A leaf follows two consecutive lights around the bend.

Wind Cliffs ties its flags, gust indicator, exposed perch, bridge and mushroom to a single clock. The spring captures wind direction on takeoff. A sheltered perch keeps the crossing alive even if a gust sets the walker back. Beyond it, the light thief leaves a narrow branch to pursue the posted star. Call after the stripe and before the catch. The reverse gust leads to a high flower shelf.

Echo Cavern uses the companion as a movable source. Mirrors advance in quarter turns with a tap or the nearby hand. The splitter sends two simultaneous rays to the bridge and door. Its third target lies in the water reflection. The last beam crosses a movable mirror track. The ram charges along the player's chosen line and slides the heavy mirror onto its socket. The cave answers with echoes of the River and Wind phrases.

Dawn Summit begins under a violet sky. The warming star frees a leaf for a limited crossing. Call from the far shore before refreezing. At the river, a sheltered post and two mirrors thaw the barrier. Retracting the beam lays temporary sliding ice from near to far. Each completed crossing advances the sky. For the last pair of roots, the spirit holds the single star while the walker stands on its partner. The light divides and the first flower appears only when sunrise is complete. Two stars travel together to a blooming sapling.

### Live forest rendering

The [visual review](docs/enchanted-nature/README.md) pairs scenes at identical route positions. A player should be able to spot the star, the pale spirits and the destination against each biome's shadows. Keep backgrounds cooler and lower in contrast than the path. Use hard light bands and small highlights, with the 4 × 4 threshold pattern reserved for transitions, occasional surface flecks, veils and glows. The orbit, short-axis projection, integer scale and nearest sampling are unchanged.

- A secret has a rose silhouette with eight cupped outer petals, five shorter petals and a gold centre. The bud unfolds only when the route sets `revealed`. The final petals and pollen disperse after `flower` changes. Starting with an owned flower produces no burst. A trailing scout leans clear of a nearby opening flower. Perched companions keep their exact anchors. Garden cups, wildflower clusters and decorative lotuses have fewer and smaller petals. The interactive lily reads its opening and warning state from the existing simulation.
- Sweep trunks, branches and roots along tapering curves. Smaller boughs support overlapping, bowed sprays. A seeded eight-cell relief sheet cuts leaf silhouettes and assigns five pigment bands. Two cells are reserved for drooping moss. The willow leans over water, old emerald trees frame the glades, dark trees carry a few luminous tips and the golden elder spreads wider amber boughs around the central gates.
- Shallow water, cast shapes, submerged stone and shelter occupy separate channels of a field painted during scene construction. Bank and vegetation stamps bend in a moving current. A second small tile breaks the wave fronts. This is an approximation of reflections with no second camera or scene pass. The marsh drifts slowly, the cave reflects mineral colours, ice is still and Dawn Summit follows its existing sunrise value. Contact rings are instanced independently of the gameplay surfaces.
- The path sits in front of translucent mist and broken shafts of light. Portal stone and threshold buffers are shared per room. The brightness parameter determines whether the doorway can illuminate the stone and floor. Locks, checks and flower marks keep their independent shapes. Both spirits have independent eyelid morphs without separate eye draws.
- Lower detail reduces leaf folds, clumps and atmosphere. The two visual reduction settings stop the decorative clock and suppress the extra mist, motes and collection burst. Gameplay signals keep their normal timing. Textures follow scene disposal and the CPU-side relief and wave patterns can be reused. No rendered objects are persisted in player data.

### Distant landscapes

See the [Living Horizons comparison sheets](docs/living-horizons/README.md) for all eleven routes. Preserve the existing shoreline, camera and playable silhouette. Build the horizon in world space beyond the trees. The sky, far divide, valley, landmark, near bank and playable path should each be easy to distinguish. Keep distant light softer than the carried star. Echo's indigo arches and the turquoise chambers in Crystal Cave have enclosed ceilings. Reserve narrow luminous lines for the player's optics.

Use the route number to select the background. Its elevation survey, slope, erosion, vegetation, sky, interest points and movement are independent of the shared foreground forms. Sample the same high points and architecture at every quality. Decorative foliage and weather can become sparser. Keep landmark seeds independent from the amount of vegetation that comes before them. Scene disposal releases the GPU resources.

Let the simulation clock drive the landscape. Wind cues use the recorded gust. Checkpoint and completion state affect colour and ambient movement only. Keep Dawn Summit's sunrise tied to the existing journey, including its ending. Low detail or either visual reduction setting stops optional movement while preserving the narrative light change.

### Obstacle art and feedback

Keep [the obstacle catalog](docs/art/obstacle-design-catalog.md) in sync with the level definitions, chapter classes and home. A common visual language should make the same action legible through different materials. Light goes into a gold seat. A wing invites a companion. An outlined arrow travels with a rotating lens. A star receives a ray. A broken seal closes on a saved landing. A trail of inward teeth stays visible even when the player disables motion.

Draw the simulation's surfaces. A growing crossing exposes its load-bearing strands before the walkable top. When it times out, count down with leaf pairs or rim marks while keeping the entire usable area. Preserve the separate receiver, door latch and retreat states in Echo. Follow the simulated edge of the ice on the summit. If a blocking object is nearer the camera than a character, reveal that character through a local cutaway.

Only the renderer owns facet colours, physical trim, reaction poses and transient effects. A light attached to a moving carrier may have a display offset to keep its centre visible. Never feed that offset back to the solver. Level loads, checkpoint recovery and quality rebuilds sample the current state. The existing game clock drives every new reaction. See the [comparison plates and capture recipe](docs/art/README.md).

### Portal architecture

Use the [three portal families](docs/portal-redesign/README.md) at home and at both ends of each route. The crown and inner path distinguish sun, crystal and flower. The stationary seal identifies the destination even without colour. Keep the lock, completion mark and flower unobstructed. The stone, opening, ground plane and pivot stay fixed while the light moves through the carved channels.

Keep entry and exit cues on the existing visit, completion and return events. Approach light uses player distance only for shading. The gate latch, proximity checks and progress rules own traversal. Suppress decorative motion when either visual reduction preference is enabled.

## Beyond the Dawn · ranks 12–15

Light returns from Dawn Summit as a resource that can be shared. The two lights in the summit finale retain their meaning there. Beyond the summit, Stay transfers the single playable star. Come always brings the companion back. A projection, watered leaf or recorded echo never becomes a second usable light.

| Journey | First discovery | Development | Reunion |
| --- | --- | --- | --- |
| Rain Gardens | Water follows a tilted leaf. | Split the stream, fill both basins and carry water from an elevated source. | The wing and the root seal open a Rainflower staircase. |
| Amber Conservatory | A vine halves the height of a climb. | Turn a vine into a bridge, shrink a plant to admit light, then climb beside the powered gear. | A sprout, a vine and a canopy open the glass roof. |
| Moonshadow Observatory | A wing casts a dark path between silver edges. | Choose a crescent, align the dials and project from the tower. | Reunite the lantern and the moth constellation. |
| Sea of Memories | Record a path from shell to pearl. | Replace a recording at the fork and restore three island memories. | The echo and companion sustain the crossing to the first dawn. |

Dark patterns have no collision unless they belong to a marked receiver. Protect the last supporting shadow during recall. Protect occupied leaves from transformation. Checkpoints reconstruct solved banks from the stone number. Transient flow, angles, commands, recordings and cinematic time never enter a save. Each flower is optional and remains reachable by backtracking. The last stone of the Sea restores daylight and the route home.

The [chapter notes](docs/beyond-the-dawn/README.md) cover art, audio, saved states, release constraints and browser testing.


## HD world and The Depths

Keep the opening's 360-unit short-axis composition. Resolve density per device. Auto starts at High, lowers decorative load first and never selects Ultra. [Quality rules](docs/cinematic-world-overhaul/quality-presets.md) describe display limits and the fallback ladder.

Dawn Summit remains the end of the companion chapter. Rank 12 opens the first destination on each outer bank. Beyond the Dawn occupies the west wing. The Depths introduces currents, a suspended web, a bell ride and thermal cooling on the east. Both retain the star, companion, fall recovery and garden. Earlier ranks keep their earned access. Only a witnessed clear earns a completion mark on the outer banks. [Destination rules](docs/cinematic-world-overhaul/gate-architecture.md) separate each of the nineteen entrances from its durable progression keys.

Record restoration before the reveal. All endings allow Pause and Skip. In Ocean the guide sings and turns while the ride stays bound to the bell. Keep Ember's 34-second ceremony and quiet six-second version intact. See the [playable journey guide](docs/hd-world-expansion/README.md).

## Cinematic world · nineteen destinations

Follow the [art bible](docs/cinematic-world-overhaul/art-bible.md) and review [matched scenes](docs/cinematic-world-overhaul/gallery.md). Give surface relief a stable local scale. Stage clusters behind the receiving edge and keep the star legible with decorative movement off. In Depths, place one illuminated subject above the useful light, then leave a quiet strip across the player line. Each silhouette has a different support system. Cut a wet shelf into a grotto, hold a loom between four bent cables, articulate a singer in open water and frame the firebird between basalt runs. The bell crown and the active strips follow the journey, while the ornamental whale alone fits its pose to the viewport.

In Beyond the Dawn, apply the same value grouping in daylight, amber glass, moonlight and dawn. Give a collector a cupped body and a walking leaf a flat top. Keep the valve, growth sign, shadow dial and recording station clear of decorative detail. Concentrate material changes at cut edges, supports, spouts and contact points. Put the distant groves and ruins in world space. Preserve the projection, discrete lighting, cap, preference handling and source of every safe edge.

See [the paired views, art notes and constraints](docs/luminous-environments/README.md).

At the third hearth the phoenix turns away from the lava column, lowering its shoulders to keep both wings beneath the landscape prompt. The Astral Ocean school gives the singer room on either side of its song. Only decorative animals adjust to these views. See the [portrait and landscape comparisons](docs/luminous-environments/garden-and-creatures.md).

### Ember Depths · the guardian's covenant

Keep the ancient caldera specific to The Depths at gate 15. Lead from the watch post through the split sanctuary and the column chamber to a stone sun above the updraft. The same split diamond appears on the pier, in the wheel and on the feather. Cool stone, moving lava and bright path markings must stay visually separate. The guardian's arc moves from a sleeping witness to a traveller, then a guide passing through the distant sun gate. One quill returns to the lava after the last flight. Completing the existing gate records restoration before any cinematic frame. Returning home grants no additional item. Either reduction preference replaces the aerial choreography with a quiet six-second crossing.

See the [art, timeline, camera and validation record](docs/ember-phoenix-overhaul/README.md) and [the last feather](docs/ember-phoenix-overhaul/last-feather/README.md).
