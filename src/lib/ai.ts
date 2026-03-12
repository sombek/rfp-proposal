import OpenAI from 'openai'
import { buildRegulationsContext } from './saudi-regulations'
import type {
  RFP,
  CompanyProfile,
  Proposal,
  RfpTimeEstimate,
  EstimateFactor,
  EstimateBreakdown,
  EstimateDifficulty,
} from './types'

let _openai: OpenAI | null = null

function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }
  return _openai
}

function buildProposalPrompt(
  rfpTitle: string,
  rfpDescription: string,
  rfpRequirements: string[],
  rfpDeliverables: string[],
  rfpBudget: string,
  companyName: string,
  companyDescription: string,
  companyCapabilities: string[],
  companyCertifications: string[],
  companyProjects: { name: string; client: string; description: string }[],
  rfpCategory?: string,
): string {
  const regulationsContext = buildRegulationsContext(rfpCategory)

  return `أنت خبير في كتابة العروض والمقترحات الحكومية في المملكة العربية السعودية باللغة العربية. لديك معرفة عميقة بالتشريعات والأنظمة السعودية ذات العلاقة بالمشتريات الحكومية. قم بإنشاء مسودة عرض فني ومالي احترافي بناءً على المعلومات التالية:

## معلومات طلب العرض (RFP):
- العنوان: ${rfpTitle}
- الوصف: ${rfpDescription}
- المتطلبات: ${rfpRequirements.join('، ')}
- المخرجات المطلوبة: ${rfpDeliverables.join('، ')}
- الميزانية التقديرية: ${rfpBudget}

## معلومات الشركة المتقدمة:
- اسم الشركة: ${companyName}
- الوصف: ${companyDescription}
- القدرات: ${companyCapabilities.join('، ')}
- الشهادات: ${companyCertifications.join('، ')}
- المشاريع السابقة: ${companyProjects.map((p) => `${p.name} (${p.client}): ${p.description}`).join(' | ')}

${regulationsContext}

## المطلوب:
اكتب عرضاً فنياً ومالياً متكاملاً يتضمن:
1. الملخص التنفيذي
2. مؤهلات الشركة وخبراتها
3. فهم نطاق العمل
4. المنهجية التقنية المقترحة
5. خطة التنفيذ والجدول الزمني (مقسمة لمراحل)
6. فريق العمل المقترح (مع توضيح نسب السعودة)
7. العرض المالي التفصيلي
8. خطة إدارة المخاطر (تشمل المخاطر التنظيمية)
9. خطة الدعم والصيانة
10. الامتثال التنظيمي والمحتوى المحلي

اكتب بأسلوب مهني واحترافي باللغة العربية. استخدم تنسيق Markdown. تأكد من دمج متطلبات التشريعات السعودية بشكل طبيعي في جميع أقسام العرض وليس كقسم منفصل فقط.`
}

export async function generateProposalDraft(
  rfpTitle: string,
  rfpDescription: string,
  rfpRequirements: string[],
  rfpDeliverables: string[],
  rfpBudget: string,
  companyName: string,
  companyDescription: string,
  companyCapabilities: string[],
  companyCertifications: string[],
  companyProjects: { name: string; client: string; description: string }[],
): Promise<string> {
  const prompt = buildProposalPrompt(
    rfpTitle, rfpDescription, rfpRequirements, rfpDeliverables, rfpBudget,
    companyName, companyDescription, companyCapabilities, companyCertifications, companyProjects,
  )

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 6000,
    temperature: 0.7,
  })

  return response.choices[0]?.message?.content || 'فشل في توليد المسودة'
}

export async function chatWithAI(
  message: string,
  context: string,
): Promise<string> {
  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `أنت مساعد ذكي متخصص في إدارة بيانات الشركات. ساعد المستخدم في إضافة وتعديل بيانات الشركة بناءً على ما يخبرك به. 
        
السياق الحالي لبيانات الشركة:
${context}

عندما يصف المستخدم شركته، قم باستخراج المعلومات وإرجاعها بصيغة JSON مع الحقول التالية:
name, description, sector, employees, founded, address, phone, email, website, capabilities (مصفوفة), certifications (مصفوفة), previousProjects (مصفوفة من {name, client, year, description}).

إذا لم يكن السؤال عن تحديث بيانات الشركة، فقط أجب بشكل طبيعي باللغة العربية.
قم بالرد بصيغة JSON فقط إذا طلب المستخدم تحديث البيانات، وإلا رد بنص عادي.`,
      },
      { role: 'user', content: message },
    ],
    max_tokens: 2000,
    temperature: 0.5,
  })

  return response.choices[0]?.message?.content || 'عذراً، حدث خطأ في المعالجة'
}

const COMPLEXITY_KEYWORDS: Record<string, { weight: number; label: string }> = {
  'تكامل': { weight: 3, label: 'تكامل مع أنظمة خارجية' },
  'موردين': { weight: 4, label: 'تنسيق مع موردين' },
  'معدات': { weight: 4, label: 'توفير معدات' },
  'استيراد': { weight: 5, label: 'استيراد من الخارج' },
  'رخص': { weight: 2, label: 'رخص تقنية أو تنظيمية' },
  'شهادات': { weight: 2, label: 'شهادات اعتماد' },
  'أمن سيبراني': { weight: 3, label: 'متطلبات أمن سيبراني' },
  'تدريب': { weight: 1, label: 'برنامج تدريب' },
  'نقل بيانات': { weight: 3, label: 'ترحيل ونقل بيانات' },
  'API': { weight: 2, label: 'واجهات برمجة' },
  'تطبيق جوال': { weight: 2, label: 'تطوير تطبيق جوال' },
  'iOS': { weight: 2, label: 'تطوير iOS' },
  'Android': { weight: 2, label: 'تطوير Android' },
  'ذكاء اصطناعي': { weight: 3, label: 'حلول ذكاء اصطناعي' },
  'تعلم الآلة': { weight: 3, label: 'نماذج تعلم الآلة' },
  'GIS': { weight: 3, label: 'نظام معلومات جغرافية' },
  'SIEM': { weight: 4, label: 'نظام SIEM متقدم' },
  'SOC': { weight: 4, label: 'مركز عمليات أمنية' },
  'حوكمة': { weight: 2, label: 'متطلبات حوكمة' },
  'ETL': { weight: 2, label: 'أدوات ETL' },
  'SSO': { weight: 1, label: 'نظام تسجيل دخول موحد' },
  'السجل الصحي': { weight: 3, label: 'تكامل سجلات صحية' },
  'بيانات ضخمة': { weight: 3, label: 'معالجة بيانات ضخمة' },
}

const SUPPLIER_KEYWORDS = [
  'معدات', 'أجهزة', 'موردين', 'مورد', 'استيراد', 'توريد',
  'عروض أسعار', 'شراء', 'تجهيزات', 'عتاد', 'بنية تحتية',
]

const LICENSING_KEYWORDS = [
  'رخص', 'رخصة', 'ترخيص', 'تراخيص', 'اشتراك', 'اشتراكات',
  'شهادة', 'شهادات', 'اعتماد',
]

function textContains(text: string, keywords: string[]): string[] {
  return keywords.filter((kw) => text.includes(kw))
}

export function estimateRfpTime(
  rfp: RFP,
  company: CompanyProfile,
  pastProposals: Proposal[],
): RfpTimeEstimate {
  const allText = [
    rfp.title, rfp.description,
    ...rfp.requirements, ...rfp.deliverables,
  ].join(' ')

  const factors: EstimateFactor[] = []
  let complexityScore = 0

  // 1. Analyze requirements count
  const reqCount = rfp.requirements.length
  if (reqCount <= 4) {
    factors.push({ name: 'عدد المتطلبات', impact: 'positive', description: `${reqCount} متطلبات فقط - نطاق محدود` })
  } else if (reqCount <= 6) {
    complexityScore += 2
    factors.push({ name: 'عدد المتطلبات', impact: 'neutral', description: `${reqCount} متطلبات - نطاق متوسط` })
  } else {
    complexityScore += 5
    factors.push({ name: 'عدد المتطلبات', impact: 'negative', description: `${reqCount} متطلبات - نطاق واسع يحتاج دراسة تفصيلية` })
  }

  // 2. Budget complexity
  if (rfp.budgetAmount > 12_000_000) {
    complexityScore += 4
    factors.push({ name: 'حجم المشروع', impact: 'negative', description: `ميزانية كبيرة (${rfp.budget}) تتطلب عرض مالي تفصيلي ومراجعة دقيقة` })
  } else if (rfp.budgetAmount > 7_000_000) {
    complexityScore += 2
    factors.push({ name: 'حجم المشروع', impact: 'neutral', description: `ميزانية متوسطة (${rfp.budget})` })
  } else {
    factors.push({ name: 'حجم المشروع', impact: 'positive', description: `ميزانية محدودة (${rfp.budget}) - عرض مالي مباشر` })
  }

  // 3. Supplier/procurement needs
  const supplierMatches = textContains(allText, SUPPLIER_KEYWORDS)
  if (supplierMatches.length > 0) {
    complexityScore += supplierMatches.length * 3
    factors.push({
      name: 'توفير معدات وموردين',
      impact: 'negative',
      description: `يتطلب التنسيق مع موردين للحصول على عروض أسعار (${supplierMatches.join('، ')}) - يضيف وقتاً للتواصل والمفاوضات`,
    })
  }

  // 4. Licensing check against company capabilities
  const licenseMatches = textContains(allText, LICENSING_KEYWORDS)
  if (licenseMatches.length > 0) {
    const companyText = [...company.capabilities, ...company.certifications].join(' ')
    const hasLicenses = licenseMatches.some((kw) => companyText.includes(kw))
    if (hasLicenses) {
      factors.push({
        name: 'الرخص والشهادات',
        impact: 'positive',
        description: 'الشركة تمتلك الشهادات والرخص المطلوبة - لا حاجة لإجراءات إضافية',
      })
    } else {
      complexityScore += 4
      factors.push({
        name: 'الرخص والشهادات',
        impact: 'negative',
        description: 'قد تحتاج الشركة للحصول على رخص أو شهادات إضافية',
      })
    }
  }

  // 5. Capability match
  const capabilityText = company.capabilities.join(' ')
  const matchingCaps = rfp.requirements.filter((req) =>
    company.capabilities.some((cap) =>
      req.includes(cap.split(' ').slice(0, 2).join(' ')) ||
      cap.includes(req.split(' ').slice(0, 2).join(' '))
    ),
  )
  const capMatchRate = rfp.requirements.length > 0
    ? matchingCaps.length / rfp.requirements.length
    : 0

  if (capMatchRate > 0.5) {
    factors.push({
      name: 'توافق القدرات',
      impact: 'positive',
      description: `قدرات الشركة تتوافق مع ${Math.round(capMatchRate * 100)}% من المتطلبات - خبرة سابقة تسرّع الإعداد`,
    })
  } else {
    complexityScore += 3
    factors.push({
      name: 'توافق القدرات',
      impact: 'negative',
      description: 'بعض المتطلبات خارج نطاق الخبرة المباشرة - تحتاج بحث وتحضير إضافي',
    })
  }

  // 6. Past experience with similar RFPs
  const relatedProposals = pastProposals.filter(
    (p) => p.rfpId === rfp.id || p.rfpTitle.includes(rfp.category),
  )
  const wonProposals = relatedProposals.filter((p) => p.outcome === 'won')
  if (wonProposals.length > 0) {
    factors.push({
      name: 'خبرة سابقة',
      impact: 'positive',
      description: `فزنا بـ ${wonProposals.length} مشاريع مشابهة سابقاً - يمكن الاستفادة من القوالب والخبرة`,
    })
  } else if (relatedProposals.length > 0) {
    factors.push({
      name: 'خبرة سابقة',
      impact: 'neutral',
      description: `تقدمنا لـ ${relatedProposals.length} مشاريع مشابهة سابقاً`,
    })
  } else {
    complexityScore += 2
    factors.push({
      name: 'خبرة سابقة',
      impact: 'negative',
      description: 'لا توجد مقترحات سابقة مشابهة - يحتاج بناء من الصفر',
    })
  }

  // 7. Technical complexity keywords
  let techComplexity = 0
  for (const [keyword, config] of Object.entries(COMPLEXITY_KEYWORDS)) {
    if (allText.includes(keyword)) {
      techComplexity += config.weight
    }
  }
  if (techComplexity > 10) {
    complexityScore += 5
    factors.push({ name: 'التعقيد التقني', impact: 'negative', description: 'متطلبات تقنية متقدمة ومتعددة تحتاج فريقاً متخصصاً' })
  } else if (techComplexity > 5) {
    complexityScore += 2
    factors.push({ name: 'التعقيد التقني', impact: 'neutral', description: 'متطلبات تقنية متوسطة التعقيد' })
  } else {
    factors.push({ name: 'التعقيد التقني', impact: 'positive', description: 'متطلبات تقنية مباشرة وواضحة' })
  }

  // 8. Integration requirements
  const integrationKeywords = ['تكامل', 'ربط', 'واجهات برمجة', 'API', 'SSO', 'نظام خارجي']
  const integrationCount = integrationKeywords.filter((kw) => allText.includes(kw)).length
  if (integrationCount >= 3) {
    complexityScore += 4
    factors.push({ name: 'التكامل مع أنظمة', impact: 'negative', description: `${integrationCount} تكاملات مطلوبة مع أنظمة خارجية - تحتاج تنسيق وتوثيق` })
  } else if (integrationCount > 0) {
    complexityScore += 1
    factors.push({ name: 'التكامل مع أنظمة', impact: 'neutral', description: `${integrationCount} تكاملات بسيطة مطلوبة` })
  }

  // Calculate difficulty
  let difficulty: EstimateDifficulty
  if (complexityScore <= 5) difficulty = 'easy'
  else if (complexityScore <= 12) difficulty = 'medium'
  else if (complexityScore <= 20) difficulty = 'hard'
  else difficulty = 'complex'

  // Calculate total days
  const baseDays = { easy: 5, medium: 10, hard: 16, complex: 25 }[difficulty]
  const supplierDays = supplierMatches.length > 0 ? Math.min(supplierMatches.length * 3, 10) : 0
  const integrationDays = integrationCount >= 3 ? 3 : integrationCount > 0 ? 1 : 0
  const totalDays = baseDays + supplierDays + integrationDays

  // Build breakdown
  const breakdown: EstimateBreakdown[] = [
    { phase: 'دراسة الكراسة والمتطلبات', days: Math.max(1, Math.round(totalDays * 0.15)), description: 'قراءة وتحليل جميع متطلبات الكراسة وتحديد النطاق' },
    { phase: 'تحليل الفجوات والقدرات', days: Math.max(1, Math.round(totalDays * 0.1)), description: 'مقارنة المتطلبات بقدرات الشركة وتحديد الفجوات' },
  ]

  if (supplierMatches.length > 0) {
    breakdown.push({
      phase: 'التواصل مع الموردين',
      days: supplierDays,
      description: 'طلب عروض أسعار من الموردين والتفاوض',
    })
  }

  breakdown.push(
    { phase: 'إعداد العرض الفني', days: Math.max(2, Math.round(totalDays * 0.3)), description: 'كتابة المنهجية الفنية وخطة التنفيذ وفريق العمل' },
    { phase: 'إعداد العرض المالي', days: Math.max(1, Math.round(totalDays * 0.15)), description: 'تسعير الحل وإعداد جداول التكلفة التفصيلية' },
    { phase: 'المراجعة الداخلية والاعتماد', days: Math.max(2, Math.round(totalDays * 0.2)), description: 'مراجعة فنية ومالية وقانونية داخلية' },
  )

  // Confidence based on data quality
  let confidence = 70
  if (wonProposals.length > 0) confidence += 15
  if (capMatchRate > 0.5) confidence += 10
  if (supplierMatches.length === 0) confidence += 5
  confidence = Math.min(95, confidence)

  // Summary
  const difficultyLabel = { easy: 'سهلة', medium: 'متوسطة', hard: 'صعبة', complex: 'معقدة' }[difficulty]
  const negativeFacts = factors.filter((f) => f.impact === 'negative')
  const positiveFacts = factors.filter((f) => f.impact === 'positive')

  let summary = `تقدير ${totalDays} يوم عمل لدراسة وإعداد العرض. الصعوبة: ${difficultyLabel}.`
  if (positiveFacts.length > 0) {
    summary += ` نقاط القوة: ${positiveFacts.map((f) => f.name).join('، ')}.`
  }
  if (negativeFacts.length > 0) {
    summary += ` التحديات: ${negativeFacts.map((f) => f.name).join('، ')}.`
  }

  return {
    totalDays,
    difficulty,
    confidencePercent: confidence,
    factors,
    breakdown,
    summary,
    aiEnhanced: false,
  }
}

export async function estimateRfpTimeWithAI(
  rfp: RFP,
  company: CompanyProfile,
  pastProposals: Proposal[],
): Promise<RfpTimeEstimate> {
  const heuristic = estimateRfpTime(rfp, company, pastProposals)

  if (!process.env.OPENAI_API_KEY) return heuristic

  try {
    const prompt = `أنت محلل متخصص في تقدير وقت إعداد العروض الحكومية في السعودية. حلل الكراسة التالية وقدّر الوقت اللازم لدراستها وإعداد العرض.

## الكراسة:
- العنوان: ${rfp.title}
- الجهة: ${rfp.entity}
- الوصف: ${rfp.description}
- المتطلبات: ${rfp.requirements.join('، ')}
- المخرجات: ${rfp.deliverables.join('، ')}
- الميزانية: ${rfp.budget}
- الفئة: ${rfp.category}

## قدرات الشركة:
- القدرات: ${company.capabilities.join('، ')}
- الشهادات: ${company.certifications.join('، ')}
- مشاريع سابقة: ${company.previousProjects.map((p) => p.name).join('، ')}

## التقدير الأولي: ${heuristic.totalDays} يوم عمل (${heuristic.difficulty})

أعطني تقديراً دقيقاً بصيغة JSON فقط (بدون markdown):
{
  "totalDays": number,
  "difficulty": "easy"|"medium"|"hard"|"complex",
  "summary": "ملخص قصير بالعربية",
  "adjustments": "ملاحظات على التقدير الأولي"
}`

    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      temperature: 0.3,
    })

    const content = response.choices[0]?.message?.content || ''
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const aiResult = JSON.parse(jsonMatch[0])
      return {
        ...heuristic,
        totalDays: aiResult.totalDays || heuristic.totalDays,
        difficulty: aiResult.difficulty || heuristic.difficulty,
        summary: aiResult.summary || heuristic.summary,
        aiEnhanced: true,
        confidencePercent: Math.min(95, heuristic.confidencePercent + 10),
      }
    }
  } catch {
    // Fall back to heuristic
  }

  return heuristic
}
