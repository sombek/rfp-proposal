import { defineConfig, type PluginOption } from 'vite'
import tsConfigPaths from 'vite-tsconfig-paths'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

function streamingApiPlugin(): PluginOption {
  return {
    name: 'streaming-api',
    configureServer(server) {
      server.middlewares.use('/api/stream-draft', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        let body = ''
        for await (const chunk of req) body += chunk

        try {
          const { proposalId } = JSON.parse(body)
          const dataDir = path.join(process.cwd(), 'data')

          const proposals = JSON.parse(fs.readFileSync(path.join(dataDir, 'proposals.json'), 'utf-8'))
          const rfps = JSON.parse(fs.readFileSync(path.join(dataDir, 'rfps.json'), 'utf-8'))
          const company = JSON.parse(fs.readFileSync(path.join(dataDir, 'company.json'), 'utf-8'))

          const proposal = proposals.find((p: any) => p.id === proposalId)
          if (!proposal) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Proposal not found' }))
            return
          }

          const rfp = rfps.find((r: any) => r.id === proposal.rfpId)
          if (!rfp) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'RFP not found' }))
            return
          }

          const apiKey = process.env.OPENAI_API_KEY
          if (!apiKey) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'OpenAI API key not configured' }))
            return
          }

          const { buildRegulationsContext } = await import('./src/lib/saudi-regulations')
          const regulationsContext = buildRegulationsContext(rfp.category)

          const prompt = `أنت خبير في كتابة العروض والمقترحات الحكومية في المملكة العربية السعودية باللغة العربية. لديك معرفة عميقة بالتشريعات والأنظمة السعودية ذات العلاقة بالمشتريات الحكومية. قم بإنشاء مسودة عرض فني ومالي احترافي بناءً على المعلومات التالية:

## معلومات طلب العرض (RFP):
- العنوان: ${rfp.title}
- الوصف: ${rfp.description}
- المتطلبات: ${rfp.requirements.join('، ')}
- المخرجات المطلوبة: ${rfp.deliverables.join('، ')}
- الميزانية التقديرية: ${rfp.budget}

## معلومات الشركة المتقدمة:
- اسم الشركة: ${company.name}
- الوصف: ${company.description}
- القدرات: ${company.capabilities.join('، ')}
- الشهادات: ${company.certifications.join('، ')}
- المشاريع السابقة: ${company.previousProjects.map((p: any) => p.name + ' (' + p.client + '): ' + p.description).join(' | ')}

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

          res.setHeader('Content-Type', 'text/event-stream')
          res.setHeader('Cache-Control', 'no-cache')
          res.setHeader('Connection', 'keep-alive')
          res.setHeader('Access-Control-Allow-Origin', '*')

          const { default: OpenAI } = await import('openai')
          const openai = new OpenAI({ apiKey })

          const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 6000,
            temperature: 0.7,
            stream: true,
          })

          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || ''
            if (text) {
              res.write(`data: ${JSON.stringify({ text })}\n\n`)
            }
          }

          res.write('data: [DONE]\n\n')
          res.end()
        } catch (err: any) {
          console.error('Stream error:', err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: err.message }))
          } else {
            res.write(`data: ${JSON.stringify({ error: 'حدث خطأ في التوليد' })}\n\n`)
            res.end()
          }
        }
      })

      server.middlewares.use('/api/analyze-risks', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        let body = ''
        for await (const chunk of req) body += chunk

        try {
          const { proposalId } = JSON.parse(body)
          const dataDir = path.join(process.cwd(), 'data')

          const proposals = JSON.parse(fs.readFileSync(path.join(dataDir, 'proposals.json'), 'utf-8'))
          const rfps = JSON.parse(fs.readFileSync(path.join(dataDir, 'rfps.json'), 'utf-8'))

          const proposal = proposals.find((p: any) => p.id === proposalId)
          if (!proposal) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Proposal not found' }))
            return
          }

          const rfp = rfps.find((r: any) => r.id === proposal.rfpId)
          if (!rfp) {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'RFP not found' }))
            return
          }

          const apiKey = process.env.OPENAI_API_KEY
          if (!apiKey) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'OpenAI API key not configured' }))
            return
          }

          const prompt = `أنت خبير في تحليل المخاطر للعروض والمقترحات الحكومية في المملكة العربية السعودية. قم بتحليل المقترح التالي واستخرج أهم المخاطر التي يجب الانتباه لها.

## معلومات طلب العرض (RFP):
- العنوان: ${rfp.title}
- المتطلبات: ${rfp.requirements.join('، ')}
- المخرجات المطلوبة: ${rfp.deliverables.join('، ')}
- الميزانية التقديرية: ${rfp.budget}
- الموعد النهائي: ${rfp.deadline}

## محتوى المقترح:
${proposal.content}

## المطلوب:
حلل المقترح واستخرج أهم 5 إلى 7 مخاطر رئيسية. ركز على:
- الفجوات بين متطلبات طلب العرض وما يقدمه المقترح
- مخاطر الجدول الزمني وضيق المواعيد
- مخاطر الميزانية والتكاليف
- مخاطر تقنية وتعقيدات التنفيذ
- مخاطر الامتثال التنظيمي
- مخاطر الموارد البشرية والكفاءات

أعد الإجابة بصيغة JSON فقط (مصفوفة) بالشكل التالي:
[
  {
    "title": "عنوان المخاطرة",
    "description": "وصف مختصر للمخاطرة",
    "severity": "high أو medium أو low",
    "mitigation": "الإجراء المقترح للتخفيف من المخاطرة"
  }
]

أعد JSON فقط بدون أي نص إضافي أو تنسيق markdown.`

          const { default: OpenAI } = await import('openai')
          const openai = new OpenAI({ apiKey })

          const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 2000,
            temperature: 0.4,
          })

          const content = response.choices[0]?.message?.content || '[]'

          let risks
          try {
            risks = JSON.parse(content.replace(/```json?\n?/g, '').replace(/```/g, '').trim())
          } catch {
            risks = []
          }

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ risks }))
        } catch (err: any) {
          console.error('Risk analysis error:', err)
          res.statusCode = 500
          res.end(JSON.stringify({ error: err.message }))
        }
      })

      server.middlewares.use('/api/edit-draft', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        let body = ''
        for await (const chunk of req) body += chunk

        try {
          const { currentContent, instruction, chatHistory } = JSON.parse(body)

          const apiKey = process.env.OPENAI_API_KEY
          if (!apiKey) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'OpenAI API key not configured' }))
            return
          }

          const { buildRegulationsContext } = await import('./src/lib/saudi-regulations')
          const regulationsContext = buildRegulationsContext()

          const messages: { role: string; content: string }[] = [
            {
              role: 'system',
              content: `أنت خبير في كتابة وتعديل العروض والمقترحات الحكومية في المملكة العربية السعودية باللغة العربية.
لديك معرفة عميقة بالتشريعات والأنظمة السعودية (المحتوى المحلي، نظام المنافسات، الأمن السيبراني، حماية البيانات، نطاقات، رؤية 2030).
لديك مسودة عرض فني ومالي يريد المستخدم إجراء تعديل محدد عليها.

${regulationsContext}

## القواعد الصارمة:
1. أعد المسودة الكاملة بالكامل بتنسيق Markdown
2. طبّق فقط التعديل المحدد الذي طلبه المستخدم - لا أكثر ولا أقل
3. يجب أن تبقى جميع الأقسام والفقرات والنصوص التي لم يطلب المستخدم تعديلها كما هي بالضبط - حرفياً دون أي تغيير
4. لا تحذف أي قسم أو محتوى لم يطلب المستخدم حذفه
5. لا تضف أقساماً جديدة لم يطلبها المستخدم
6. لا تعيد صياغة أو تحسّن أي نص لم يطلب المستخدم تعديله
7. لا تضف تعليقات أو شرح عن التغييرات - فقط أعد المسودة المعدّلة
8. حافظ على نفس تنسيق Markdown ونفس ترتيب الأقسام
9. عند تعديل أي قسم، تأكد من مراعاة التشريعات السعودية ذات العلاقة

المسودة الحالية:
${currentContent}`,
            },
          ]

          if (chatHistory && chatHistory.length > 0) {
            for (const msg of chatHistory) {
              messages.push({ role: msg.role, content: msg.content })
            }
          }

          messages.push({ role: 'user', content: instruction })

          res.setHeader('Content-Type', 'text/event-stream')
          res.setHeader('Cache-Control', 'no-cache')
          res.setHeader('Connection', 'keep-alive')
          res.setHeader('Access-Control-Allow-Origin', '*')

          const { default: OpenAI } = await import('openai')
          const openai = new OpenAI({ apiKey })

          const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: messages as any,
            max_tokens: 8000,
            temperature: 0.3,
            stream: true,
          })

          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || ''
            if (text) {
              res.write(`data: ${JSON.stringify({ text })}\n\n`)
            }
          }

          res.write('data: [DONE]\n\n')
          res.end()
        } catch (err: any) {
          console.error('Edit stream error:', err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: err.message }))
          } else {
            res.write(`data: ${JSON.stringify({ error: 'حدث خطأ في التعديل' })}\n\n`)
            res.end()
          }
        }
      })

      server.middlewares.use('/api/analyze-bids', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        let body = ''
        for await (const chunk of req) body += chunk

        try {
          const { rfx, bids, vendors, criteria: evalCriteria, scores } = JSON.parse(body)

          const apiKey = process.env.OPENAI_API_KEY
          if (!apiKey) {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'NO_API_KEY' }))
            return
          }

          const vendorContext = (vendors as any[]).map((v: any) => {
            let ctx = `- ${v.name}: التصنيف: ${v.classification}، المنطقة: ${v.region}، التقييم: ${v.rating}/5، عدد العقود: ${v.contractsCount}، إجمالي قيمة العقود: ${v.totalContractsValue} ريال`
            if (v.reputationNotes) ctx += `\n  ملاحظات السمعة: ${v.reputationNotes}`
            if (v.performanceHistory?.length) {
              ctx += '\n  سجل الأداء:'
              for (const p of v.performanceHistory) {
                ctx += `\n    • ${p.projectName} (${p.year}): ${p.deliveryOnTime ? 'تسليم في الوقت' : 'تأخر في التسليم'}، جودة: ${p.qualityRating}/5 — ${p.notes}`
              }
            }
            return ctx
          }).join('\n')

          const bidsContext = (bids as any[]).map((b: any) => {
            const docs = b.documents
            const missing: string[] = []
            if (!docs.technical) missing.push('العرض الفني')
            if (!docs.financial) missing.push('العرض المالي')
            if (!docs.qualification) missing.push('وثائق التأهيل')
            if (!docs.guarantee) missing.push('خطاب الضمان')
            const bidScores = scores?.[b.vendorId] || {}
            const scoreText = Object.entries(bidScores).map(([k, v]) => `${k}: ${v}`).join('، ')
            return `- ${b.vendorName} (${b.vendorId}): السعر: ${b.totalPrice} ريال، تاريخ التقديم: ${b.submissionDate}${missing.length ? '، وثائق ناقصة: ' + missing.join('، ') : '، جميع الوثائق مكتملة'}${scoreText ? '، الدرجات: ' + scoreText : ''}`
          }).join('\n')

          const criteriaText = (evalCriteria as any[]).map((c: any) => `${c.label} (${c.weight}%)`).join('، ')

          const prompt = `أنت خبير تقييم عروض مشتريات في المملكة العربية السعودية. لديك معرفة عميقة بنظام المنافسات والمشتريات الحكومية. قم بتحليل العروض التالية بشكل شامل ومحايد وأعد تقريرك بصيغة JSON.

## بيانات المنافسة:
- العنوان: ${rfx.title}
- الرقم المرجعي: ${rfx.referenceNumber}
- النوع: ${rfx.type}
- القيمة التقديرية: ${rfx.estimatedValue} ريال سعودي
- الوصف: ${rfx.description}

## معايير التقييم:
${criteriaText}

## العروض المقدمة:
${bidsContext}

## بيانات الموردين وسجلهم:
${vendorContext}

## المطلوب:
حلل كل العروض بعمق وحيادية وأعد تقريراً شاملاً بصيغة JSON التالية بالضبط:

{
  "executiveSummary": "ملخص تنفيذي شامل من 3-4 فقرات يغطي المشهد التنافسي وجودة العروض وأبرز الملاحظات",
  "vendorAnalyses": [
    {
      "vendorId": "v-X",
      "vendorName": "اسم المورد",
      "technicalSummary": "ملخص العرض الفني — الحل المقترح والمنهجية والفريق",
      "financialSummary": "ملخص العرض المالي — هيكل التسعير ومحركات القيمة",
      "strengths": ["نقطة قوة 1", "نقطة قوة 2"],
      "weaknesses": ["نقطة ضعف 1", "نقطة ضعف 2"],
      "riskFlags": ["تنبيه مخاطر 1", "تنبيه 2"],
      "thingsToWatch": ["نقطة يجب التحقق منها 1", "نقطة 2"]
    }
  ],
  "comparison": {
    "dimensions": [
      { "dimension": "البعد", "winner": "اسم المورد الفائز", "reasoning": "السبب" }
    ],
    "overallRanking": [
      { "rank": 1, "vendorName": "اسم المورد", "justification": "تبرير الترتيب" }
    ]
  },
  "vendorReputation": [
    {
      "vendorName": "اسم المورد",
      "reputationScore": "ممتاز/جيد/مقبول/ضعيف",
      "trackRecord": "ملخص سجل الأداء والسمعة",
      "concerns": ["أي مخاوف إن وجدت"]
    }
  ],
  "riskAlerts": [
    {
      "severity": "high/medium/low",
      "title": "عنوان التنبيه",
      "description": "وصف مفصل",
      "affectedVendor": "اسم المورد أو 'عام'",
      "recommendation": "التوصية"
    }
  ],
  "negotiationInsights": [
    {
      "vendorName": "اسم المورد",
      "leveragePoints": ["نقطة تفاوض 1"],
      "priceNegotiationPotential": "مرتفع/متوسط/منخفض",
      "nonPriceConcessions": ["تنازلات غير سعرية يمكن طلبها"]
    }
  ],
  "awardRecommendation": {
    "recommendedVendor": "اسم المورد الموصى به",
    "reasoning": "تبرير مفصل للتوصية",
    "alternativeScenarios": [
      { "scenario": "في حال إعطاء أولوية للسعر", "recommendation": "اسم المورد", "reasoning": "السبب" }
    ],
    "nextSteps": ["الخطوة التالية 1", "الخطوة 2"]
  }
}

تعليمات مهمة:
- كن محايداً تماماً في التحليل
- أشر إلى أي مخالفات لنظام المنافسات والمشتريات السعودي
- انتبه للأسعار المنخفضة بشكل غير طبيعي (أقل من 70% من المتوسط)
- انتبه لاكتمال الوثائق والضمانات
- قدم نصائح عملية قابلة للتنفيذ
- اكتب كل المحتوى باللغة العربية
- أعد JSON فقط بدون أي نص إضافي أو تنسيق markdown`

          const { default: OpenAI } = await import('openai')
          const openai = new OpenAI({ apiKey })

          const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 6000,
            temperature: 0.4,
          })

          const content = response.choices[0]?.message?.content || '{}'
          let analysis
          try {
            analysis = JSON.parse(content.replace(/```json?\n?/g, '').replace(/```/g, '').trim())
          } catch {
            analysis = { error: 'PARSE_ERROR', raw: content }
          }

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ analysis }))
        } catch (err: any) {
          console.error('Bid analysis error:', err)
          res.statusCode = 500
          res.end(JSON.stringify({ error: err.message }))
        }
      })
    },
  }
}

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    streamingApiPlugin(),
    tsConfigPaths(),
    tanstackStart(),
    viteReact(),
    tailwindcss(),
  ],
})
