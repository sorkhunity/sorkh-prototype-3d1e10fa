import { db } from "../lib/db";
import { Lesson, Challenge, ContentItem } from '../types';

export const SKATE_IMAGE = "/__l5e/assets-v1/deab1f65-719c-4ef9-9f52-2ebbf9f6ec32/prototype-restaurant.jpg";

export const INITIAL_LESSONS: Omit<Lesson, 'id' | 'created_at'>[] = [
  {
    title: 'آموزش تعادل و توقف اولیه',
    description: 'یادگیری اصولی ایستادن روی اسکیت، حفظ تعادل بدن، و اجرای توقف تی (T-Stop) به ساده‌ترین روش.',
    category: 'balance',
    level: 'beginner',
    duration: '۱۲ دقیقه',
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnail: SKATE_IMAGE,
    xp_reward: 120
  },
  {
    title: 'پرش مانع شهری و عبور از موانع',
    description: 'تسلط بر تکنیک پرش روی موانع کوچک، انعطاف زانوها و فرود نرم برای اسکیت‌سواری ایمن در شهر.',
    category: 'jump',
    level: 'intermediate',
    duration: '۱۸ دقیقه',
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnail: SKATE_IMAGE,
    xp_reward: 200
  },
  {
    title: 'اسکیت هاکی: سرعت و تغییر مسیر ناگهانی',
    description: 'تکنیک‌های حرفه‌ای کنترل سرعت، چرخش‌های سریع ۹۰ و ۱۸۰ درجه و پاس‌کاری پایه در هاکی.',
    category: 'hockey',
    level: 'advanced',
    duration: '۲۵ دقیقه',
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnail: SKATE_IMAGE,
    xp_reward: 350
  },
  {
    title: 'حرکات نمایشی اینلاین و اسپین',
    description: 'چرخش روی دو چرخ (Toe Spin)، حرکت به عقب و تکنیک‌های تعادلی پیشرفته برای نمایش‌های خیابانی.',
    category: 'freestyle',
    level: 'advanced',
    duration: '۲۲ دقیقه',
    video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnail: SKATE_IMAGE,
    xp_reward: 300
  }
];

export const INITIAL_CHALLENGES: Omit<Challenge, 'id' | 'created_at'>[] = [
  {
    title: 'چالش پرش مانع شهری',
    description: 'از روی ۳ مانع با فاصله استاندارد عبور کنید، ویدئوی خود را آپلود کنید و ۵۰۰ امتیاز XP بگیرید!',
    difficulty: 'intermediate',
    xp_reward: 500,
    participants_count: 142,
    deadline: '۳ روز دیگر',
    image_url: SKATE_IMAGE
  },
  {
    title: 'مسابقه تعادل روی یک پا (۵۰ متر)',
    description: 'بدون زمین خوردن ۵۰ متر را فقط با پای راست اسکیت کنید و رکورد خود را در جدول ثبت کنید.',
    difficulty: 'beginner',
    xp_reward: 300,
    participants_count: 218,
    deadline: '۵ روز دیگر',
    image_url: SKATE_IMAGE
  },
  {
    title: 'مارپیچ سرعتی بین ۶ مانع',
    description: 'سریع‌ترین زمان عبور از مارپیچ مخروطی را ثبت کنید و نشان طلای سرعت اسکیت‌لاین را ببرید.',
    difficulty: 'advanced',
    xp_reward: 750,
    participants_count: 89,
    deadline: 'امروز پایان می‌یابد',
    image_url: SKATE_IMAGE
  }
];

export const SUBSCRIPTION_PLANS = [
  {
    id: 'plan_bronze',
    name: 'پلن برنزی',
    price: 290000,
    amount: 290000,
    currency: 'تومان',
    period: '۳ ماهه',
    description: 'دسترسی به تمام دروس مبتدی، چالش‌های هفتگی و گروه تمرینی',
    features: ['دسترسی کامل به دروس مبتدی', 'شرکت در چالش‌های گروهی', 'کسب امتیاز XP و نشان‌ها', 'پشتیبانی انجمن']
  },
  {
    id: 'plan_silver',
    name: 'پلن نقره‌ای',
    price: 590000,
    amount: 590000,
    currency: 'تومان',
    period: '۶ ماهه',
    description: 'محبوب‌ترین پلن برای نوجوانان با آنالیز ویدئوی تمرین توسط مربی',
    features: ['تمام امکانات پلن برنزی', 'آنالیز اختصاصی ویدئو توسط مربی', 'دسترسی به دروس متوسط و پیشرفته', 'نشان طلایی پروفایل'],
    popular: true
  },
  {
    id: 'plan_gold',
    name: 'پلن طلایی',
    price: 990000,
    amount: 990000,
    currency: 'یک ساله',
    period: '۱۲ ماهه',
    description: 'دسترسی نامحدود + جلسات مشاوره مستقیم و کارگاه‌های آنلاین تخصصی',
    features: ['دسترسی نامحدود VIP به تمام بخش‌ها', 'جلسه مشاوره آنلاین ماهانه با مربی ارشد', 'ارسال سریع بازخورد چالش‌ها', 'تندیس دیجیتال قهرمان اسکیت‌لاین']
  }
];

export const INITIAL_CONTENT: Omit<ContentItem, 'id' | 'created_at'>[] = [
  {
    kind: 'text',
    title: 'راهنمای ایمنی اولیه برای نوجوانان در پیست اسکیت',
    body: 'استفاده از کلاه ایمنی استاندارد، مچ‌بند، آرنج‌بند و زانوبند برای هر اسکیت‌بازی الزامی است. قبل از شروع حرکت، حتماً ۱۰ دقیقه حرکات کششی انجام دهید.',
    status: 'published'
  },
  {
    kind: 'text',
    title: 'نکات طلایی برای انتخاب سایز و مدل اسکیت اینلاین مناسب',
    body: 'اسکیت باید کاملاً کیپ پا باشد اما به انگشتان فشار نیاورد. چرخ‌های با قطر ۷۲ تا ۸۰ میلی‌متر برای شروع بهترین گزینه هستند.',
    status: 'published'
  }
];

export const seedDatabase = async (onError?: (msg: string) => void) => {
  try {
    const existingLessons = await db.query('skate_lessons', { limit: 1 });
    if (existingLessons.rows.length === 0) {
      for (const l of INITIAL_LESSONS) {
        await db.insert('skate_lessons', l);
      }
    }

    const existingChallenges = await db.query('skate_challenges', { limit: 1 });
    if (existingChallenges.rows.length === 0) {
      for (const c of INITIAL_CHALLENGES) {
        await db.insert('skate_challenges', c);
      }
    }

    const existingContent = await db.query('skate_content', { limit: 1 });
    if (existingContent.rows.length === 0) {
      for (const ct of INITIAL_CONTENT) {
        await db.insert('skate_content', ct);
      }
    }
  } catch (err: any) {
    console.error('Seed error:', err);
    if (onError) onError('خطا در بارگذاری اولیه اطلاعات پایگاه داده.');
  }
};
