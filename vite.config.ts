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

          const prompt = `أنت خبير في كتابة العروض والمقترحات الحكومية في السعودية باللغة العربية. قم بإنشاء مسودة عرض فني ومالي احترافي بناءً على المعلومات التالية:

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

          res.setHeader('Content-Type', 'text/event-stream')
          res.setHeader('Cache-Control', 'no-cache')
          res.setHeader('Connection', 'keep-alive')
          res.setHeader('Access-Control-Allow-Origin', '*')

          const { default: OpenAI } = await import('openai')
          const openai = new OpenAI({ apiKey })

          const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 4000,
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

          const messages: { role: string; content: string }[] = [
            {
              role: 'system',
              content: `أنت خبير في كتابة وتعديل العروض والمقترحات الحكومية باللغة العربية.
لديك مسودة عرض فني ومالي يريد المستخدم إجراء تعديل محدد عليها.

## القواعد الصارمة:
1. أعد المسودة الكاملة بالكامل بتنسيق Markdown
2. طبّق فقط التعديل المحدد الذي طلبه المستخدم - لا أكثر ولا أقل
3. يجب أن تبقى جميع الأقسام والفقرات والنصوص التي لم يطلب المستخدم تعديلها كما هي بالضبط - حرفياً دون أي تغيير
4. لا تحذف أي قسم أو محتوى لم يطلب المستخدم حذفه
5. لا تضف أقساماً جديدة لم يطلبها المستخدم
6. لا تعيد صياغة أو تحسّن أي نص لم يطلب المستخدم تعديله
7. لا تضف تعليقات أو شرح عن التغييرات - فقط أعد المسودة المعدّلة
8. حافظ على نفس تنسيق Markdown ونفس ترتيب الأقسام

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
