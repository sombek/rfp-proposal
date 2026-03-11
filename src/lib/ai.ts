import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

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
): string {
  return `أنت خبير في كتابة العروض والمقترحات الحكومية باللغة العربية. قم بإنشاء مسودة عرض فني ومالي احترافي بناءً على المعلومات التالية:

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

## المطلوب:
اكتب عرضاً فنياً ومالياً متكاملاً يتضمن:
1. الملخص التنفيذي
2. مؤهلات الشركة وخبراتها
3. فهم نطاق العمل
4. المنهجية التقنية المقترحة
5. خطة التنفيذ والجدول الزمني (مقسمة لمراحل)
6. فريق العمل المقترح
7. العرض المالي التفصيلي
8. خطة إدارة المخاطر
9. خطة الدعم والصيانة

اكتب بأسلوب مهني واحترافي باللغة العربية. استخدم تنسيق Markdown.`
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

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 4000,
    temperature: 0.7,
  })

  return response.choices[0]?.message?.content || 'فشل في توليد المسودة'
}

export async function chatWithAI(
  message: string,
  context: string,
): Promise<string> {
  const response = await openai.chat.completions.create({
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
