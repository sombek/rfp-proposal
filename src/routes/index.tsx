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
              منصة العروض والمشتريات
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
            >
              نظام العروض
            </Link>
            <Link
              to="/procurement/dashboard"
              className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
            >
              نظام المشتريات
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="mx-auto max-w-7xl px-6 py-24 text-center">
          <div className="mx-auto max-w-3xl">
            <div className="mb-6 inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-sm font-medium text-primary-700">
              منصة متكاملة لإدارة المناقصات والمشتريات
            </div>
            <h1 className="text-5xl font-bold leading-tight tracking-tight text-gray-900 sm:text-6xl">
              منصة ذكية متكاملة
              <span className="text-primary-600"> للمناقصات والمشتريات</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-gray-600">
              نظامان متكاملان في منصة واحدة — أدِر عروضك ومقترحاتك، أو أنشئ وأدِر طلبات الشراء والتعاقد، مدعومان بالذكاء الاصطناعي ومتوافقان مع الأنظمة السعودية.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/dashboard"
                className="rounded-lg bg-primary-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-primary-600/25 hover:bg-primary-700 transition-all hover:shadow-primary-600/40"
              >
                نظام إدارة العروض ←
              </Link>
              <Link
                to="/procurement/dashboard"
                className="rounded-lg bg-emerald-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition-all hover:shadow-emerald-600/40"
              >
                نظام إدارة المشتريات ←
              </Link>
              <Link
                to="/tenders"
                className="rounded-lg border border-gray-300 bg-white px-8 py-3.5 text-base font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
              >
                تصفح سوق المناقصات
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
              نظامان متخصصان لتغطية جميع احتياجاتك
            </p>
          </div>

          <div className="mt-16 grid gap-8 lg:grid-cols-2">
            {/* Card 1: Proposals System */}
            <div className="group relative overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm transition-all hover:shadow-lg hover:border-blue-300">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-primary-600" />
              <div className="p-8">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-100 text-3xl">
                    📄
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      نظام إدارة العروض والمقترحات
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      للشركات التي تتقدم على المناقصات — أعد عروضك بذكاء
                    </p>
                  </div>
                </div>

                <ul className="space-y-3 mb-8">
                  <FeatureItem color="blue" text="سوق المناقصات — تصفح المناقصات المتاحة" />
                  <FeatureItem color="blue" text="ذاكرة الشركة — منتجاتك ومشاريعك السابقة" />
                  <FeatureItem color="blue" text="مطابقة الموردين — اكتشف الفجوات واقترح البدائل" />
                  <FeatureItem color="blue" text="توليد المقترحات بالذكاء الاصطناعي — مسودة 90% جاهزة" />
                  <FeatureItem color="blue" text="تتبع وإدارة سير العمل" />
                </ul>

                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 transition-colors"
                >
                  دخول نظام العروض ←
                </Link>
              </div>
            </div>

            {/* Card 2: Procurement System */}
            <div className="group relative overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm transition-all hover:shadow-lg hover:border-emerald-300">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-emerald-600" />
              <div className="p-8">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-100 text-3xl">
                    🏛️
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      نظام إدارة المشتريات والتعاقد
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      للجهات المشترية — أنشئ طلبات الشراء وأدِر دورة التعاقد
                    </p>
                  </div>
                </div>

                <ul className="space-y-3 mb-8">
                  <FeatureItem color="green" text="طلبات الشراء — إنشاء ومتابعة بالذكاء الاصطناعي" />
                  <FeatureItem color="green" text="بناء كراسات الشروط — محرر ذكي متوافق مع النظام السعودي" />
                  <FeatureItem color="green" text="تقييم العروض — مصفوفة تقييم شفافة" />
                  <FeatureItem color="green" text="إدارة العقود — من التوقيع للتنفيذ" />
                  <FeatureItem color="green" text="موافقات ذكية — سير عمل بدون كود" />
                </ul>

                <Link
                  to="/procurement/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  دخول نظام المشتريات ←
                </Link>
              </div>
            </div>
          </div>

          {/* Card 3: Marketplace */}
          <div className="mt-8">
            <div className="group relative overflow-hidden rounded-2xl border border-purple-200 bg-white shadow-sm transition-all hover:shadow-lg hover:border-purple-300">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-purple-600" />
              <div className="p-8">
                <div className="flex flex-col items-center text-center sm:flex-row sm:text-right sm:items-start gap-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-3xl">
                    🏪
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900">
                      سوق المناقصات
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      تصفح المناقصات المتاحة من المنصات الحكومية والخاصة
                    </p>
                    <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
                      <FeatureItem color="purple" text="مناقصات من اعتماد، نوبكو، وغيرها" />
                      <FeatureItem color="purple" text="نسبة مطابقة ذكية مع قدرات شركتك" />
                      <FeatureItem color="purple" text="تنبيهات فورية للفرص المناسبة" />
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Link
                      to="/tenders"
                      className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 transition-colors"
                    >
                      تصفح المناقصات ←
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="border-t border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-20 text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              جاهز للبدء؟
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              اختر النظام المناسب لك وابدأ الآن
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/dashboard"
                className="rounded-lg bg-primary-600 px-10 py-4 text-lg font-semibold text-white shadow-lg shadow-primary-600/25 hover:bg-primary-700 transition-all"
              >
                نظام العروض
              </Link>
              <Link
                to="/procurement/dashboard"
                className="rounded-lg bg-emerald-600 px-10 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition-all"
              >
                نظام المشتريات
              </Link>
            </div>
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
                منصة العروض والمشتريات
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

function FeatureItem({ color, text }: { color: 'blue' | 'green' | 'purple'; text: string }) {
  const checkColors = {
    blue: 'text-primary-600',
    green: 'text-emerald-600',
    purple: 'text-purple-600',
  }
  return (
    <li className="flex items-center gap-2 text-sm text-gray-700">
      <span className={`font-bold ${checkColors[color]}`}>✓</span>
      <span>{text}</span>
    </li>
  )
}
