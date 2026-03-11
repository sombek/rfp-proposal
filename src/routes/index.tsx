import { createFileRoute, Link } from '@tanstack/react-router'
import '~/styles/app.css'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <div className="min-h-screen bg-linear-to-bl from-primary-50 via-white to-primary-100">
      <nav className="border-b border-gray-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white font-bold text-lg">
              ع
            </div>
            <span className="text-xl font-bold text-gray-900">
              نظام العروض
            </span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors">
              المميزات
            </a>
            <a href="#about" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors">
              عن النظام
            </a>
            <Link
              to="/dashboard"
              className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
            >
              دخول النظام
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="mx-auto max-w-7xl px-6 py-24 text-center">
          <div className="mx-auto max-w-3xl">
            <div className="mb-6 inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-sm font-medium text-primary-700">
              منصة متكاملة لإدارة العروض
            </div>
            <h1 className="text-5xl font-bold leading-tight tracking-tight text-gray-900 sm:text-6xl">
              نظام إدارة طلبات
              <span className="text-primary-600"> العروض والمقترحات</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-gray-600">
              منصة ذكية ومتكاملة لإدارة دورة حياة طلبات العروض من البداية إلى النهاية.
              قم بإنشاء وتتبع وتقييم العروض بكفاءة عالية وشفافية تامة مع دعم الذكاء الاصطناعي.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Link
                to="/dashboard"
                className="rounded-lg bg-primary-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary-600/25 hover:bg-primary-700 transition-all hover:shadow-primary-600/40"
              >
                دخول لوحة التحكم
              </Link>
              <Link
                to="/rfps"
                className="rounded-lg border border-gray-300 bg-white px-8 py-3.5 text-base font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
              >
                تصفح طلبات العروض
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-6 py-20">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              كل ما تحتاجه في مكان واحد
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              أدوات متقدمة لتسهيل عملية إدارة العروض والمقترحات
            </p>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon="🤖"
              title="توليد المقترحات بالذكاء الاصطناعي"
              description="استخدم الذكاء الاصطناعي لتوليد مسودات مقترحات احترافية بناءً على متطلبات طلب العرض وبيانات شركتك."
            />
            <FeatureCard
              icon="📊"
              title="لوحة تحكم متقدمة"
              description="تابع حالة جميع المقترحات مع مؤشرات SLA ومراحل سير العمل في لوحة تحكم واحدة."
            />
            <FeatureCard
              icon="🔄"
              title="سير عمل قابل للتخصيص"
              description="أنشئ وخصص مسارات سير العمل حسب متطلبات منظمتك مع دعم الإرجاع والتعليقات."
            />
            <FeatureCard
              icon="🏢"
              title="بنك معلومات الشركة"
              description="احفظ جميع بيانات شركتك وقدراتها ومشاريعها السابقة لاستخدامها في المقترحات."
            />
            <FeatureCard
              icon="📋"
              title="طلبات عروض حكومية"
              description="تصفح طلبات العروض من الجهات الحكومية وأنشئ مقترحات مخصصة لكل طلب."
            />
            <FeatureCard
              icon="📈"
              title="تتبع وتاريخ كامل"
              description="سجل كامل لجميع التغييرات والموافقات والملاحظات في كل خطوة من سير العمل."
            />
          </div>
        </section>

        <section id="about" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-20 text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              جاهز للبدء؟
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              ادخل النظام الآن وابدأ بإدارة مقترحاتك بذكاء
            </p>
            <Link
              to="/dashboard"
              className="mt-8 inline-block rounded-lg bg-primary-600 px-10 py-4 text-lg font-semibold text-white shadow-lg shadow-primary-600/25 hover:bg-primary-700 transition-all"
            >
              دخول النظام
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-gray-900 text-gray-400">
        <div className="mx-auto max-w-7xl px-6 py-12">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-600 text-white font-bold text-sm">
                ع
              </div>
              <span className="text-sm font-medium text-gray-300">
                نظام العروض والمقترحات
              </span>
            </div>
            <p className="text-sm">
              © {new Date().getFullYear()} جميع الحقوق محفوظة
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string
  title: string
  description: string
}) {
  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-8 shadow-sm transition-all hover:border-primary-200 hover:shadow-md">
      <div className="mb-4 text-4xl">{icon}</div>
      <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>
    </div>
  )
}
