import { ArrowUpRight, Bot, CheckCircle2, ClipboardCheck, Code2, FileSearch, Globe2, LineChart, MessageSquareText, Search, Sparkles, Workflow } from 'lucide-react'

const services: Array<{ icon: typeof Globe2; title: string; subtitle: string; items: string[] }> = [
  {
    icon: Globe2,
    title: '网站建设与技术优化',
    subtitle: '让网站结构、体验与抓取基础更适合业务增长。',
    items: ['独立站信息架构与页面规划', '响应式体验与基础性能优化', '站内链接、索引与技术 SEO'],
  },
  {
    icon: Search,
    title: 'Google SEO 与内容增长',
    subtitle: '围绕真实搜索需求，建立可持续的内容优化路径。',
    items: ['关键词与搜索意图研究', '标题、摘要与内容结构优化', '内链体系与重点页面规划'],
  },
  {
    icon: Bot,
    title: 'GEO / AI 搜索优化',
    subtitle: '提升内容被生成式搜索发现、理解与引用的机会。',
    items: ['答案前置与问题式内容结构', '作者、时效与实体信息完善', '结构化数据与 AI 爬虫许可检查'],
  },
  {
    icon: LineChart,
    title: '持续监测与优化复盘',
    subtitle: '由团队按项目提供周期诊断、优化执行与复盘。',
    items: ['SEO / GEO 双维度定期检查', '关键词与重点页面持续观察', '问题优先级与下一阶段行动清单'],
  },
]

const process = [
  { title: '提交需求', text: '提供网址、业务类型和当前最希望解决的问题。' },
  { title: '初步诊断', text: '结合页面扫描与人工沟通，确认优先优化方向。' },
  { title: '确认方案', text: '明确服务范围、交付内容、报价与实施周期。' },
  { title: '实施复盘', text: '推进优化、复核结果，并更新后续行动清单。' },
]

const deliverables = ['页面诊断报告', '问题优先级清单', '技术与内容优化建议', '重点页面执行方案', '阶段复盘记录']

export function ServicesPage() {
  return (
    <div className="animate-fade-up space-y-5">
      <section className="relative overflow-hidden rounded-xl border border-white/10 bg-sidebar p-6 text-sidebar-foreground shadow-glow lg:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)] lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" />JUNYUE GROWTH SERVICES</div>
            <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">把诊断结果，变成下一步增长行动。</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-sidebar-muted">从网站建设、SEO 技术优化到 GEO / AI 搜索内容优化，君越为企业提供可沟通、可交付、可持续复盘的数字增长服务。</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar" href="https://junyuehub.com/site/contact" target="_blank" rel="noreferrer">
                提交优化需求<ArrowUpRight className="size-4" />
              </a>
              <a className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 px-6 text-sm font-medium text-sidebar-foreground transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="https://junyuehub.com/site/solutions" target="_blank" rel="noreferrer">
                查看官网服务<ArrowUpRight className="size-4" />
              </a>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 text-sm font-medium"><MessageSquareText className="size-4 text-primary" />从一份网址开始沟通</div>
            <p className="mt-3 text-sm leading-6 text-sidebar-muted">在官网联系页提交你的网站与业务目标，团队会根据实际情况确认适合的服务方案。</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-sidebar-muted"><CheckCircle2 className="size-4 text-success" />官网联系页展示当前有效咨询渠道</div>
          </div>
        </div>
      </section>

      <section>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="text-xs font-medium text-primary">服务范围</div><h2 className="mt-1 text-xl font-semibold tracking-tight">建站优化与数字增长服务</h2></div>
          <p className="text-sm text-muted-foreground">可按项目组合，不必一次购买全部服务</p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {services.map(({ icon: Icon, title, subtitle, items }) => (
            <article key={title} className="app-card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-glow">
              <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><Icon className="size-5" /></div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{subtitle}</p>
              <ul className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                {items.map((item) => <li key={item} className="flex items-start gap-2 text-muted-foreground"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />{item}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="app-card p-5 lg:p-6">
        <div className="flex items-center gap-2"><Workflow className="size-5 text-primary" /><h2 className="text-lg font-semibold tracking-tight">合作流程</h2></div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {process.map((item, index) => (
            <div key={item.title} className="relative rounded-xl border border-border bg-surface-soft p-4">
              <div className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{index + 1}</span><h3 className="font-medium">{item.title}</h3></div>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <section className="app-card p-5 lg:p-6">
          <div className="flex items-center gap-2"><ClipboardCheck className="size-5 text-accent" /><h2 className="text-lg font-semibold tracking-tight">常见交付内容</h2></div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">具体交付以双方确认的服务范围为准，重点是把每项建议落实到负责人和下一步动作。</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {deliverables.map((item) => <div key={item} className="flex items-center gap-3 rounded-lg border border-border bg-surface-soft p-3 text-sm"><FileSearch className="size-4 shrink-0 text-primary" />{item}</div>)}
          </div>
        </section>
        <section className="app-card p-5 lg:p-6">
          <div className="flex items-center gap-2"><Sparkles className="size-5 text-accent" /><h2 className="text-lg font-semibold tracking-tight">工具与服务如何配合</h2></div>
          <div className="mt-4 space-y-4 text-sm leading-6 text-muted-foreground">
            <p><strong className="text-foreground">桌面工具用于快速定位问题。</strong>你可以先扫描目标页面，导出报告并标记最关心的检查项。</p>
            <p><strong className="text-foreground">团队服务用于判断与落地。</strong>结合行业、内容和业务目标，确认技术方案、内容优先级与实施细节。</p>
            <div className="flex items-start gap-2 rounded-lg bg-primary-soft p-3 text-primary"><Code2 className="mt-0.5 size-4 shrink-0" /><span>诊断评分是优化依据，不构成对搜索排名、AI 引用率或流量结果的承诺。</span></div>
          </div>
        </section>
      </div>

      <section className="app-card flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
        <div><div className="text-xs font-medium text-primary">开始合作</div><h2 className="mt-1 text-xl font-semibold tracking-tight">告诉我们你的网址和目标</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">服务范围、报价与实施周期以实际沟通为准，不在工具中预设价格或交期。</p></div>
        <a className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:self-auto" href="https://junyuehub.com/site/contact" target="_blank" rel="noreferrer">前往官网联系我们<ArrowUpRight className="size-4" /></a>
      </section>
    </div>
  )
}
