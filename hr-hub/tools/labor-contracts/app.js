const form = document.querySelector('#contractForm');
const pagesRoot = document.querySelector('#pages');
const toast = document.querySelector('#toast');
const STORAGE_KEY = 'egypt-employment-contract-bilingual-v2';
let logoData = '';
let clauseOverrides = {};
const disclaimer = 'هذا النموذج من إعداد حازم موسى كنموذج استرشادي فقط، وليس صيغة رسمية معتمدة، ويجب مراجعته واعتماده قانونياً قبل الاستخدام. الموقع:';
const profile = 'https://hazem-moussa.s.gy/MfGVQg';
const translation = 'ترجمة إنجليزية استرشادية، والعبرة بالنص العربي';


const defaults = {
  contractNumber: 'EC-2026-001',
  contractDate: new Date().toISOString().slice(0, 10),
  startDate: new Date().toISOString().slice(0, 10),
  durationYears: '1', durationMonths: '0', contractType: 'fixed', languageMode: 'ar', probation: 'on', dailyHours: '8',
  employerNameAr: 'شركة النيل للتجارة', employerNameEn: 'Nile Trading Company',
  employerAddressAr: 'القاهرة، جمهورية مصر العربية', employerAddressEn: 'Cairo, Arab Republic of Egypt',
  employerRepTitleAr: 'المدير العام', employerRepTitleEn: 'General Manager',
  employeeNameAr: 'اسم العامل رباعيًا', employeeNameEn: 'Employee Full Name',
  employeeAddressAr: 'القاهرة، جمهورية مصر العربية', employeeAddressEn: 'Cairo, Arab Republic of Egypt',
  jobTitleAr: 'محاسب', jobTitleEn: 'Accountant', departmentAr: 'الإدارة المالية', departmentEn: 'Finance Department',
  workLocationAr: 'المقر الرئيسي — القاهرة', workLocationEn: 'Head Office — Cairo',
  jobDescriptionAr: 'تنفيذ المهام المهنية المرتبطة بالوظيفة وفق تعليمات صاحب العمل ولوائح المنشأة.',
  jobDescriptionEn: 'Performing the professional duties associated with the position in accordance with the Employer’s instructions and workplace policies.',
  qualificationAr:'بكالوريوس تجارة', qualificationEn:'Bachelor of Commerce',
  paymentMethod:'bank', paymentDay:'1', benefitsAr:'', benefitsEn:'', salary: '15000'
};

const pageContent = [
  {
    enTitle: 'Individual Employment Contract', arTitle: 'عقد عمل فردي',
    en: d => `
      <div class="opening-box"><p>On <b>${dateEn(d.contractDate)}</b>, this employment contract was concluded in accordance with the applicable laws of the Arab Republic of Egypt.</p></div>
      ${kv('First Party (Employer)', d.employerNameEn)}${kv('Registered address', d.employerAddressEn)}${kv('Represented by', d.employerRepTitleEn)}${kv('Commercial register', safe(d.commercialRegister))}${kv('Tax number', safe(d.taxNumber))}
      <p>Hereinafter referred to as the “Employer” or the “First Party”.</p>
      ${kv('Second Party (Employee)', d.employeeNameEn)}${kv('Residential address', d.employeeAddressEn)}${kv('Qualification', d.qualificationEn)}${kv('National ID', safe(d.nationalId))}${kv('Insurance number', safe(d.insuranceNumber))}
      <p>Hereinafter referred to as the “Employee” or the “Second Party”. The parties, having full legal capacity, agree to the following terms.</p>`,
    ar: d => `
      <div class="opening-box"><p>إنه في يوم <b>${dateAr(d.contractDate)}</b> حُرر عقد العمل هذا وفقًا للقوانين السارية في جمهورية مصر العربية.</p></div>
      ${kv('الطرف الأول (صاحب العمل)', d.employerNameAr)}${kv('العنوان المسجل', d.employerAddressAr)}${kv('ويمثله', d.employerRepTitleAr)}${kv('السجل التجاري', safe(d.commercialRegister))}${kv('الرقم الضريبي', safe(d.taxNumber))}
      <p>ويشار إليه فيما بعد بـ«صاحب العمل» أو «الطرف الأول».</p>
      ${kv('الطرف الثاني (العامل)', d.employeeNameAr)}${kv('عنوان الإقامة', d.employeeAddressAr)}${kv('المؤهل', d.qualificationAr)}${kv('الرقم القومي', safe(d.nationalId))}${kv('الرقم التأميني', safe(d.insuranceNumber))}
      <p>ويشار إليه فيما بعد بـ«العامل» أو «الطرف الثاني». وقد اتفق الطرفان، وهما بكامل أهليتهما القانونية، على البنود الآتية.</p>`
  },
  {
    enTitle: 'Appointment & Contract Term', arTitle: 'التعيين ومدة العقد',
    en: d => `${clause('1. Appointment', `The Employer appoints the Employee as <b>${esc(d.jobTitleEn)}</b> within <b>${esc(d.departmentEn)}</b>. The Employee accepts the appointment and undertakes to perform the assigned duties professionally and faithfully.`)}
      ${clause('2. Contract term', contractTermEn(d))}
      ${clause('3. Probation (Article 90)', d.probation ? 'The Employee shall be subject to a probation period of three months from the work commencement date. The Employee shall not be placed on probation more than once by the same Employer.' : 'The parties agree that no probation period applies to this employment.')}
      ${clause('4. Commencement', `Employment commences on <b>${dateEn(d.startDate)}</b>. Continuity of service and statutory entitlements shall be calculated from that date.`)}`,
    ar: d => `${clause('البند (١): التعيين', `يُعيّن الطرف الأول الطرف الثاني بوظيفة <b>${esc(d.jobTitleAr)}</b> ضمن <b>${esc(d.departmentAr)}</b>، ويقبل العامل هذا التعيين ويلتزم بأداء مهامه بمهنية وأمانة.`)}
      ${clause('البند (٢): مدة العقد', contractTermAr(d))}
      ${clause('البند (٣): فترة الاختبار (المادة ٩٠)', d.probation ? 'يخضع العامل لفترة اختبار مدتها ثلاثة أشهر من تاريخ بدء العمل، ولا يجوز تعيينه تحت الاختبار أكثر من مرة واحدة لدى صاحب العمل ذاته.' : 'اتفق الطرفان على عدم تحديد فترة اختبار لهذا العمل.')}
      ${clause('البند (٤): بدء العمل', `يبدأ العمل بتاريخ <b>${dateAr(d.startDate)}</b>، وتُحسب مدة الخدمة والاستحقاقات القانونية اعتبارًا من هذا التاريخ.`)}`
  },
  {
    enTitle: 'Duties & Place of Work', arTitle: 'الواجبات ومكان العمل',
    en: d => `${clause('5. Duties', esc(d.jobDescriptionEn))}${clause('6. Place of work', `The principal place of work is <b>${esc(d.workLocationEn)}</b>. Temporary assignment to another suitable location may occur when business needs lawfully require it.`)}
      ${clause('7. Professional conduct', 'The Employee shall exercise due skill and care, comply with lawful instructions and workplace policies, preserve working time, and cooperate with colleagues and clients.')}
      ${clause('8. Employer obligations', 'The Employer shall provide the tools and reasonable conditions necessary for work, maintain a safe workplace, and respect the Employee’s dignity, privacy, and statutory rights.')}`,
    ar: d => `${clause('البند (٥): واجبات العامل', esc(d.jobDescriptionAr))}${clause('البند (٦): مكان العمل', `مكان العمل الأصلي هو <b>${esc(d.workLocationAr)}</b>، ويجوز التكليف المؤقت بمكان مناسب آخر إذا اقتضت حاجة العمل ذلك وفي الحدود التي يجيزها القانون.`)}
      ${clause('البند (٧): السلوك المهني', 'يلتزم العامل ببذل عناية الشخص المعتاد، وتنفيذ التعليمات المشروعة ولوائح المنشأة، والمحافظة على وقت العمل، والتعاون مع الزملاء والعملاء.')}
      ${clause('البند (٨): التزامات صاحب العمل', 'يلتزم صاحب العمل بتوفير أدوات وظروف العمل المناسبة، والمحافظة على بيئة عمل آمنة، واحترام كرامة العامل وخصوصيته وحقوقه القانونية.')}`
  },
  {
    enTitle: 'Salary, Hours & Benefits', arTitle: 'الأجر وساعات العمل والمزايا',
    en: d => `${clause('9. Monthly wage (Article 89)', `The agreed gross monthly wage is <b>EGP ${money(d.salary)}</b>, payable ${d.paymentMethod === 'cash' ? 'in cash' : 'by bank transfer'} on day <b>${esc(d.paymentDay)}</b> of each month, subject only to lawful deductions. The Employee is also entitled to an annual periodic allowance of not less than 3% of the insurance subscription wage, subject to a minimum of EGP 350 from 1 January 2027 (Minister of Planning and Economic Development Decree No. 104 of 2026).`)}
      ${clause('10. Working hours (Articles 117 and 118)', `Normal working time is <b>${esc(d.dailyHours)} hours per day</b>, excluding statutory rest breaks, subject to normal limits of eight hours per day and 48 per week, and shall be organised according to law and the Employer’s approved schedule.`)}
      ${clause('11. Overtime (Article 121)', 'Overtime shall require prior authorisation and shall be compensated at no less than the applicable statutory rates, including the legally required uplift for daytime, nighttime, weekly-rest, and public-holiday work.')}
      ${clause('12. Allowances and benefits (Article 89)', `Agreed cash or in-kind benefits: <b>${esc(d.benefitsEn)}</b>. Any other benefit follows the relevant written policy or decision.`)}`,
    ar: d => `${clause('البند (٩): الأجر الشهري (المادة ٨٩)', `اتفق الطرفان على أجر شهري إجمالي قدره <b>${moneyAr(d.salary)} جنيه مصري</b>، يُؤدى ${d.paymentMethod === 'cash' ? 'نقدًا' : 'بالتحويل البنكي'} في يوم <b>${numAr(d.paymentDay)}</b> من كل شهر، ولا يُستقطع منه إلا في الحدود التي يجيزها القانون. ويستحق العامل علاوة دورية سنوية لا تقل عن ٣٪ من أجر الاشتراك التأميني، وبحد أدنى ٣٥٠ جنيهًا اعتبارًا من ١/١/٢٠٢٧ (قرار وزير التخطيط والتنمية الاقتصادية رقم ١٠٤ لسنة ٢٠٢٦).`)}
      ${clause('البند (١٠): ساعات العمل (المادتان ١١٧ و١١٨)', `ساعات العمل العادية <b>${numAr(d.dailyHours)} ساعات يوميًا</b> بخلاف فترات الراحة، وبحد عادي أقصى ثماني ساعات يوميًا و٤٨ ساعة أسبوعيًا، وتنظم وفقًا للقانون وجدول العمل المعتمد لدى صاحب العمل.`)}
      ${clause('البند (١١): العمل الإضافي (المادة ١٢١)', 'لا يُؤدى العمل الإضافي إلا بتكليف مسبق، ويُعوض عنه بما لا يقل عن النسب القانونية المقررة للعمل النهاري والليلي وأيام الراحة والعطلات الرسمية.')}
      ${clause('البند (١٢): البدلات والمزايا (المادة ٨٩)', `المزايا النقدية والعينية المتفق عليها: <b>${esc(d.benefitsAr)}</b>. وتخضع أي مزايا أخرى للسياسة أو القرار المكتوب المنظم لها.`)}`
  },
  {
    enTitle: 'Leave & Social Protection', arTitle: 'الإجازات والحماية الاجتماعية',
    en: () => `${clause('13. Annual leave (Articles 124 and 125)', 'The Employee is entitled to paid annual leave in accordance with the applicable statutory entitlement, seniority, age, and work conditions. Leave dates shall be coordinated with operational requirements.')}
      ${clause('14. Public and weekly holidays (Articles 120 and 129)', 'The Employee is entitled to statutory public holidays and a paid weekly rest period. Work during such periods shall be compensated or replaced as permitted by law.')}
      ${clause('15. Sick and family leave (Articles 54, 126, 128 and 131)', 'Sick leave, maternity protection, emergency leave, study leave, and other statutory leave shall be granted in accordance with the applicable law and social insurance rules.')}
      ${clause('16. Social insurance (Labour Law Articles 89 and 92, and Law 148/2019)', 'The Employer shall register and insure the Employee where legally required and shall remit the prescribed contributions in accordance with social insurance legislation.')}`,
    ar: () => `${clause('البند (١٣): الإجازة السنوية (المادتان ١٢٤ و١٢٥)', 'يستحق العامل إجازة سنوية مدفوعة وفق المدد القانونية المقررة بحسب مدة الخدمة والسن وطبيعة العمل، وتحدد مواعيدها بالتنسيق مع احتياجات التشغيل.')}
      ${clause('البند (١٤): العطلات والراحة الأسبوعية (المادتان ١٢٠ و١٢٩)', 'يستحق العامل العطلات الرسمية وراحة أسبوعية مدفوعة، ويُعوض عن العمل خلالها أو يمنح بديلًا في الحدود التي يجيزها القانون.')}
      ${clause('البند (١٥): الإجازات المرضية والعائلية (المواد ٥٤ و١٢٦ و١٢٨ و١٣١)', 'تُمنح الإجازات المرضية وحماية الأمومة والعارضة والدراسية وغيرها من الإجازات القانونية وفقًا للقانون وقواعد التأمينات الاجتماعية السارية.')}
      ${clause('البند (١٦): التأمينات الاجتماعية (المادتان ٨٩ و٩٢ من قانون العمل، وقانون ١٤٨ لسنة ٢٠١٩)', 'يلتزم صاحب العمل بالتأمين على العامل متى كان ذلك واجبًا قانونًا، وبسداد الاشتراكات المقررة وفق تشريعات التأمينات الاجتماعية.')}`
  },
  {
    enTitle: 'Confidentiality & Workplace Rules', arTitle: 'السرية ولوائح العمل',
    en: () => `${clause('17. Confidentiality', 'The Employee shall keep confidential all non-public commercial, technical, financial, customer, and personnel information obtained through employment, both during and after the contract to the extent permitted by law.')}
      ${clause('18. Employer property', 'Documents, devices, access credentials, records, and other property provided for work remain the Employer’s property and shall be returned promptly upon request or termination.')}
      ${clause('19. Intellectual work product', 'Work products created within the scope of employment shall belong to the Employer to the extent permitted by applicable law, without prejudice to any mandatory moral or statutory rights.')}
      ${clause('20. Policies and discipline', 'The Employee shall comply with lawfully issued workplace, safety, data-protection, and disciplinary policies. No disciplinary action may be imposed except through the legally prescribed process.')}`,
    ar: () => `${clause('البند (١٧): السرية', 'يلتزم العامل بالمحافظة على سرية المعلومات التجارية والفنية والمالية وبيانات العملاء والعاملين غير المتاحة للجمهور التي يطلع عليها بسبب العمل، أثناء العقد وبعده في الحدود التي يجيزها القانون.')}
      ${clause('البند (١٨): ممتلكات صاحب العمل', 'تظل المستندات والأجهزة ووسائل الدخول والسجلات وغيرها مما يُسلّم للعامل لأداء العمل ملكًا لصاحب العمل، وتُرد فور طلبها أو عند انتهاء العلاقة.')}
      ${clause('البند (١٩): نتاج العمل', 'تؤول مخرجات العمل التي ينشئها العامل في نطاق وظيفته إلى صاحب العمل في الحدود التي يجيزها القانون، دون إخلال بالحقوق الأدبية أو القانونية الآمرة.')}
      ${clause('البند (٢٠): اللوائح والجزاءات', 'يلتزم العامل باللوائح المشروعة للعمل والسلامة وحماية البيانات والتأديب، ولا يوقع جزاء إلا وفق الإجراءات والضمانات المقررة قانونًا.')}`
  },
  {
    enTitle: 'Termination & Disputes', arTitle: 'انتهاء العقد وتسوية المنازعات',
    en: d => `${clause('21. Expiry and termination', terminationEn(d))}${clause('22. Notice and final dues', 'Any required notice shall be written and delivered through a provable method. Final wages, leave balance, certificates, and other dues shall be settled within the legally prescribed period.')}
      ${clause('23. Force majeure', 'Neither party shall be liable for failure caused by a duly established force-majeure event, provided that the affected party gives prompt notice and takes reasonable steps to limit the effect.')}
      ${clause('24. Dispute resolution', 'The parties shall first seek an amicable settlement. Failing settlement, the competent labour authority or labour court in Egypt shall have jurisdiction in accordance with mandatory law.')}`,
    ar: d => `${clause('البند (٢١): انتهاء العقد', terminationAr(d))}${clause('البند (٢٢): الإخطار والمستحقات النهائية', 'يكون الإخطار الواجب قانونًا مكتوبًا وبوسيلة يمكن إثباتها، وتُسوّى الأجور ورصيد الإجازات والشهادات وسائر المستحقات خلال المواعيد القانونية.')}
      ${clause('البند (٢٣): القوة القاهرة', 'لا يسأل أي من الطرفين عن عدم التنفيذ الناتج عن قوة قاهرة ثابتة، بشرط إخطار الطرف الآخر دون تأخير واتخاذ الإجراءات المعقولة للحد من آثارها.')}
      ${clause('البند (٢٤): تسوية المنازعات', 'يسعى الطرفان أولًا إلى التسوية الودية، فإن تعذرت انعقد الاختصاص للجهة العمالية أو المحكمة العمالية المختصة في مصر وفقًا للقواعد القانونية الآمرة.')}`
  },
  {
    enTitle: 'Final Provisions & Signatures', arTitle: 'أحكام ختامية وتوقيعات',
    en: d => `${clause('25. Entire agreement', 'This contract and its signed annexes contain the parties’ agreement. Any amendment must be written and signed by both parties. Mandatory legal rights remain unaffected.')}
      ${clause('26. Language and copies', 'This contract is executed in Arabic under Article 89. The English text is a reference translation and the Arabic text prevails. Four original copies are prepared: one for each party, one for the competent social insurance office, and one for the competent administrative authority.')}
      ${clause('27. Acknowledgment', 'Each party confirms that it has read, understood, and voluntarily accepted the contract, and that the data entered above is correct to the best of its knowledge.')}
      ${signatures(d, 'en')}`,
    ar: d => `${clause('البند (٢٥): كامل الاتفاق', 'يمثل هذا العقد وملاحقه الموقعة كامل اتفاق الطرفين، ولا يكون التعديل نافذًا إلا إذا كان مكتوبًا وموقعًا منهما، مع بقاء الحقوق القانونية الآمرة دون انتقاص.')}
      ${clause('البند (٢٦): اللغة والنسخ', `حُرر العقد باللغة العربية طبقًا للمادة ٨٩ من أربع نسخ أصلية${d.languageMode === 'bilingual' ? '، وأُلحقت به ترجمة إنجليزية استرشادية، والعبرة بالنص العربي' : ''}: نسخة لكل طرف، وثالثة لمكتب التأمينات الاجتماعية المختص، ورابعة للجهة الإدارية المختصة.`)}
      ${clause('البند (٢٧): الإقرار', 'يقر كل طرف بأنه قرأ العقد وفهمه وقبله بإرادة حرة، وبأن البيانات المثبتة به صحيحة في حدود علمه.')}
      ${signatures(d, 'ar')}`
  }
];

function getData() { return Object.fromEntries(new FormData(form).entries()); }
function syncTypeFields(type) {
  const employment = !['training','consultant'].includes(type);
  document.querySelectorAll('[data-duration-field]').forEach(el => el.hidden = ['unlimited','project'].includes(type));
  document.querySelector('[data-probation-field]').hidden = !employment;
  document.querySelector('[data-benefits-fields]').hidden = !employment;
}
function esc(value = '') { const el = document.createElement('div'); el.textContent = value || '—'; return el.innerHTML; }
function safe(value) { return value || ''; }
function kv(label, value) { return `<div class="key-value"><b>${label}</b><span>${esc(value)}</span></div>`; }
function clause(title, text) { return `<h3>${title}</h3><p>${text}</p>`; }
function money(value) { return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function moneyAr(value) { return Number(value || 0).toLocaleString('ar-EG', { maximumFractionDigits: 2 }); }
function numAr(value) { return String(value || '—').replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[x]); }
function dateEn(value) { if (!value) return '—'; return new Intl.DateTimeFormat('en-GB', { day:'2-digit', month:'long', year:'numeric' }).format(new Date(value + 'T12:00:00')); }
function dateAr(value) { if (!value) return '—'; return new Intl.DateTimeFormat('ar-EG', { day:'numeric', month:'long', year:'numeric' }).format(new Date(value + 'T12:00:00')); }
function totalMonths(d) { return Number(d.durationYears || 0) * 12 + Number(d.durationMonths || 0); }
function endDate(d) { const x = new Date((d.startDate || new Date().toISOString().slice(0,10)) + 'T12:00:00'); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + totalMonths(d)); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); x.setDate(x.getDate() - 1); return x.toISOString().slice(0,10); }
function contractTermEn(d) {
  if (d.contractType === 'unlimited') return `This is an unlimited-term contract commencing on <b>${dateEn(d.startDate)}</b> and continuing until lawfully terminated.`;
  if (d.contractType === 'project') return `This contract commences on <b>${dateEn(d.startDate)}</b> and continues until completion of the specific assigned project, subject to the applicable law.`;
  return `This is a fixed-term contract for <b>${totalMonths(d)} months</b>, from <b>${dateEn(d.startDate)}</b> through <b>${dateEn(endDate(d))}</b>. Renewal requires the parties’ written agreement.`;
}
function contractTermAr(d) {
  if (d.contractType === 'unlimited') return `هذا عقد غير محدد المدة يبدأ في <b>${dateAr(d.startDate)}</b> ويستمر حتى إنهائه وفقًا للقانون.`;
  if (d.contractType === 'project') return `يبدأ العقد في <b>${dateAr(d.startDate)}</b> ويستمر حتى إنجاز العمل المحدد المتفق عليه، مع مراعاة أحكام القانون.`;
  return `هذا عقد محدد المدة لمدة <b>${numAr(totalMonths(d))} شهرًا</b> يبدأ في <b>${dateAr(d.startDate)}</b> وينتهي في <b>${dateAr(endDate(d))}</b>، ويجوز تجديده باتفاق مكتوب بين الطرفين.`;
}
function terminationEn(d) {
  if (d.contractType === 'fixed') return 'The contract expires at the end of its term (Article 154). If both parties continue performing it after expiry without a written agreement, it is deemed indefinite from inception (Article 88). Early termination remains subject to mandatory law.';
  if (d.contractType === 'project') return 'The contract ends on completion of the specified work, subject to Article 155.';
  return 'Subject to Article 165, either party may terminate this indefinite contract by giving written notice three months in advance (Article 156), for a lawful and sufficient reason (Article 157).';
}
function terminationAr(d) {
  if (d.contractType === 'fixed') return 'ينتهي العقد بانقضاء مدته (المادة ١٥٤). إذا استمر الطرفان في تنفيذه بعد انقضاء المدة دون اتفاق مكتوب بينهما، عُدّ غير محدد المدة منذ إبرامه (المادة ٨٨). ويخضع الإنهاء المبكر للأحكام القانونية الآمرة.';
  if (d.contractType === 'project') return 'ينتهي العقد بإنجاز العمل المتفق عليه، مع مراعاة المادة ١٥٥.';
  return 'مع مراعاة المادة ١٦٥، يجوز لأي من الطرفين إنهاء العقد غير محدد المدة بإخطار الطرف الآخر كتابة قبل الإنهاء بثلاثة أشهر (المادة ١٥٦)، وبشرط وجود مبرر مشروع وكافٍ (المادة ١٥٧).';
}
function signatures(d, lang) {
  const en = lang === 'en';
  return `<div class="signature"><div class="signature-box"><b>${en ? 'First Party — Employer' : 'الطرف الأول — صاحب العمل'}</b><span>${esc(en ? d.employerNameEn : d.employerNameAr)}</span><span>${en ? 'Signature / Stamp' : 'التوقيع / الختم'}</span></div><div class="signature-box"><b>${en ? 'Second Party — Employee' : 'الطرف الثاني — العامل'}</b><span>${esc(en ? d.employeeNameEn : d.employeeNameAr)}</span><span>${en ? 'Signature' : 'التوقيع'}</span></div></div>`;
}

function splitBlocks(html, title, sectionIndex, lang, applyEdits = true) {
  const box = document.createElement('div'); box.innerHTML = `<h2>${title}</h2>${html}`;
  const blocks = [];
  for (const child of [...box.children]) {
    if (child.tagName === 'P' && blocks.length && blocks.at(-1).startsWith('<h3')) blocks[blocks.length - 1] += child.outerHTML;
    else blocks.push(child.outerHTML);
  }
  return blocks.map((block, index) => {
    const override = clauseOverrides[`${sectionIndex}:${index}:${lang}`];
    if (!applyEdits || override === undefined || !block.startsWith('<h3')) return block;
    const wrapper = document.createElement('div'); wrapper.innerHTML = block;
    const paragraph = wrapper.querySelector('p');
    if (paragraph) paragraph.textContent = override;
    return wrapper.innerHTML;
  });
}

function specialContent(d) {
  const training = d.contractType === 'training';
  const kindAr = training ? 'تدريب تجريبي' : 'خدمات استشارية مستقلة';
  const kindEn = training ? 'Training Agreement' : 'Independent Consultancy Agreement';
  const ar = training ? [
    'يتلقى المتدرب تدريبًا عمليًا في التخصص والمكان المحددين أعلاه لمدة العقد المبينة، تحت إشراف الجهة المدربة.',
    'تُحدد خطة التدريب والمهارات المستهدفة وساعات الحضور كتابةً، ويُراعى الحد الأدنى لسن التدريب ومتطلبات السلامة المقررة قانونًا.',
    'يتقاضى المتدرب بدل التدريب المتفق عليه، وتُراعى قواعد التأمين المقررة للتدريب، ولا يُعد هذا الاتفاق وعدًا بالتعيين.',
    'تلتزم الجهة المدربة بمنح المتدرب شهادة عند إتمام التدريب بنجاح، ويجوز إنهاء التدريب وفق الضوابط القانونية والاتفاق المكتوب.'
  ] : [
    'يقدم الاستشاري الخدمات المهنية المحددة أعلاه باستقلال فني، دون خضوع لإدارة صاحب العمل أو إشرافه الوظيفي.',
    'تحدد الأتعاب الشهرية ومواعيد السداد في هذا الاتفاق، ويلتزم الاستشاري بتنفيذ الخدمات بعناية مهنية والمحافظة على السرية.',
    'يظل الاستشاري مسؤولًا عن التزاماته الضريبية والتأمينية المستقلة بحسب الأحوال، ولا ينشئ هذا الاتفاق علاقة عمل لمجرد تسميته.',
    'يجوز إنهاء الاتفاق بإخطار كتابي قبل شهر، مع تسوية الأتعاب المستحقة عن الخدمات المنفذة.'
  ];
  const en = training ? [
    'The trainee receives practical training in the stated field and location for the agreed term under the training provider’s supervision.',
    'A written training plan shall state the target skills and attendance schedule, subject to lawful minimum age and safety rules.',
    'The trainee receives the agreed allowance. Applicable training insurance rules shall be observed. This agreement does not promise future employment.',
    'The provider shall issue a completion certificate after successful training. Termination follows the applicable law and written agreement.'
  ] : [
    'The consultant provides the stated professional services with technical independence and without employment supervision or control.',
    'The agreed monthly fee and payment date apply. The consultant shall exercise professional care and preserve confidentiality.',
    'The consultant remains responsible for independent tax and insurance obligations where applicable. The agreement’s title alone does not determine its legal classification.',
    'Either party may end the agreement with one month’s written notice, subject to settlement of fees for services performed.'
  ];
  return [{ arTitle: `عقد ${kindAr}`, enTitle: kindEn,
    ar: () => `<p>حُرر هذا الاتفاق بتاريخ ${dateAr(d.contractDate)} بين ${esc(d.employerNameAr)} و${esc(d.employeeNameAr)}، في مجال ${esc(d.jobTitleAr)} بمقر ${esc(d.workLocationAr)}. يبدأ في ${dateAr(d.startDate)} وينتهي في ${dateAr(endDate(d))}، بمقابل شهري قدره ${moneyAr(d.salary)} جنيه مصري.</p>${ar.map((x,i)=>clause(`البند (${numAr(i+1)})`,x)).join('')}${signatures(d,'ar')}`,
    en: () => `<p>This agreement was made on ${dateEn(d.contractDate)} between ${esc(d.employerNameEn)} and ${esc(d.employeeNameEn)} for ${esc(d.jobTitleEn)} services at ${esc(d.workLocationEn)}. It runs from ${dateEn(d.startDate)} to ${dateEn(endDate(d))}, for a monthly fee or allowance of EGP ${money(d.salary)}.</p>${en.map((x,i)=>clause(`Clause ${i+1}`,x)).join('')}${signatures(d,'en')}`
  }];
}

function newPage(d) {
  const bilingual = d.languageMode === 'bilingual';
  const typeTitles = {
    fixed: ['عقد عمل محدد المدة','FIXED-TERM EMPLOYMENT CONTRACT'],
    unlimited: ['عقد عمل غير محدد المدة','INDEFINITE-TERM EMPLOYMENT CONTRACT'],
    project: ['عقد عمل لإنجاز عمل معين','SPECIFIC PROJECT EMPLOYMENT CONTRACT'],
    training: ['اتفاق تدريب','TRAINING AGREEMENT'],
    consultant: ['اتفاق خدمات استشارية','CONSULTANCY AGREEMENT']
  };
  const [title, englishTitle] = typeTitles[d.contractType] || typeTitles.fixed;
  const firstPage = pagesRoot.children.length === 0;
  const logo = logoData ? `<img class="page-logo" src="${logoData}" alt="Company logo" />` : `<span></span>`;
  const article = document.createElement('article'); article.className = `contract-page ${bilingual ? 'is-bilingual' : 'is-arabic'} ${firstPage ? 'first-page' : 'continuation-page'}`;
  const header = firstPage ? `<header class="page-header">${logo}<div class="page-title"><strong>${title}</strong>${bilingual ? `<span>${englishTitle}</span>` : ''}</div><div class="contract-no">${d.contractNumber ? esc(d.contractNumber) : ""}</div></header>` : '';
  const translationNote = firstPage && bilingual ? `<div class="translation-label" dir="rtl">${translation}</div>` : '';
  article.innerHTML = `<div class="page-frame ${firstPage && bilingual ? "with-translation" : ""}">${header}${translationNote}<div class="contract-body"></div><footer class="page-footer"><div>${disclaimer} <a href="${profile}" dir="ltr">${profile}</a></div><div class="page-number"></div></footer></div>`;
  pagesRoot.append(article);
  return article.querySelector('.contract-body');
}

function validate() {
  const d = getData();
  const fields = ['contractDate','startDate','employerNameAr','employerAddressAr','employerRepTitleAr','employeeNameAr','employeeAddressAr','qualificationAr','nationalId','jobTitleAr','workLocationAr','jobDescriptionAr','paymentDay'];
  const employment = !['training','consultant'].includes(d.contractType);
  if (employment) fields.push('insuranceNumber','benefitsAr','departmentAr','dailyHours');
  if (d.languageMode === 'bilingual') {
    fields.push('employerNameEn','employeeNameEn','jobTitleEn','workLocationEn');
    if (employment) fields.push('employerAddressEn','employerRepTitleEn','employeeAddressEn','qualificationEn','departmentEn','jobDescriptionEn','benefitsEn');
  }
  let invalid = fields.find(key => !d[key]?.trim());
  let message = 'استكمل الحقل المحدد قبل المتابعة. إذا لم توجد مزايا متفق عليها، اكتب «لا توجد».';
  if (!invalid && !(Number(d.salary) > 0 && Number.isFinite(Number(d.salary)))) {
    invalid = 'salary'; message = 'أدخل مبلغًا أكبر من صفر.';
  }
  if (!invalid && ['fixed','training','consultant'].includes(d.contractType) &&
      (!(totalMonths(d) > 0) || !['durationYears','durationMonths'].every(key => Number.isInteger(Number(d[key])) && Number(d[key]) >= 0))) {
    invalid = 'durationYears'; message = 'أدخل مدة صحيحة أكبر من صفر.';
  }
  if (!invalid && employment && !(Number(d.dailyHours) > 0 && Number(d.dailyHours) <= 8)) {
    invalid = 'dailyHours'; message = 'أدخل ساعات العمل العادية اليومية بين أكثر من صفر وثماني ساعات.';
  }
  if (!invalid) {
    invalid = fields.find(key => /^(employer|employee)Name/.test(key) && d[key].trim().toLowerCase() === defaults[key]?.toLowerCase());
    if (invalid) message = 'استبدل أسماء الشركة والعامل التجريبية قبل التوليد أو التصدير.';
  }
  document.querySelector('#validationMessage').textContent = invalid ? message : '';
  if (invalid) { form.elements.namedItem(invalid)?.focus?.(); notify(message); }
  return !invalid;
}

function overflows(body) {
  return body.lastElementChild && body.lastElementChild.getBoundingClientRect().bottom >
    body.getBoundingClientRect().bottom - 14;
}

function bodyFill(body) {
  if (!body?.lastElementChild) return 0;
  const box = body.getBoundingClientRect();
  return (body.lastElementChild.getBoundingClientRect().bottom - box.top) / box.height;
}

function paginate(d, density) {
  const bilingual = d.languageMode === 'bilingual';
  pagesRoot.dataset.density = density;
  pagesRoot.innerHTML = '';
  let body = newPage(d);
  const sections = ['training','consultant'].includes(d.contractType) ? specialContent(d) : pageContent;
  for (const [sectionIndex, section] of sections.entries()) {
    const isLeaveSection = section.enTitle === 'Leave & Social Protection';
    const ar = splitBlocks(section.ar(d), section.arTitle, sectionIndex, 'ar');
    const en = bilingual ? splitBlocks(section.en(d), section.enTitle, sectionIndex, 'en') : [];
    if (ar.length > 1) {
      ar.splice(0, 2, ar[0] + ar[1]);
      if (bilingual) en.splice(0, 2, en[0] + en[1]);
    }
    for (let i = 0; i < ar.length; i++) {
      const row = document.createElement('div'); row.className = `content-row ${bilingual ? 'bilingual-row' : 'arabic-row'}`;
      row.innerHTML = bilingual ? `<div class="contract-column en">${en[i] || ''}</div><div class="contract-column ar">${ar[i]}</div>` : `<div class="contract-column ar">${ar[i]}</div>`;
      if (isLeaveSection && i === 0) row.dataset.leaveStart = 'true';
      body.append(row);
      if (overflows(body) && body.children.length > 1) {
        row.remove(); body = newPage(d); body.append(row);
      }
    }
  }
  const bodies = [...pagesRoot.querySelectorAll('.contract-body')];
  return {count:bodies.length, overflow:bodies.some(overflows), lastFill:bodyFill(bodies.at(-1))};
}

function render() {
  const d = getData();
  syncTypeFields(d.contractType);
  const bilingual = d.languageMode === 'bilingual';
  // Target at most three pages without ever hiding/truncating user-entered clauses.
  let result;
  for (const density of ['compact','dense','tight']) {
    result = paginate(d,density);
    if (result.count <= 3 && !result.overflow && (result.count === 1 || result.lastFill >= .27)) break;
  }
  // If long custom data still leaves a tiny final page, move complete rows, not text fragments.
  if (result.count > 1 && result.lastFill < .27 && !result.overflow) {
    const bodies = [...pagesRoot.querySelectorAll('.contract-body')];
    const last = bodies.at(-1), previous = bodies.at(-2);
    while (bodyFill(last) < .35 && previous.children.length > 1 && bodyFill(previous) > .60) {
      const row = previous.lastElementChild;
      last.prepend(row);
      if (overflows(last) || bodyFill(previous) < .48) { previous.append(row); break; }
    }
  }
  const count = result.count;
  [...pagesRoot.children].forEach((page,i) => { page.setAttribute('aria-label',`صفحة ${i+1} من ${count}`); page.querySelector('.page-number').textContent = `${numAr(i+1)} / ${numAr(count)}`; });
  pagesRoot.classList.toggle('has-print-overflow', result.overflow);
  document.querySelector('#statusBadge').textContent = `${numAr(count)} ${count === 1 ? 'صفحة' : 'صفحات'}`;
  document.querySelector('#previewDescription').textContent = bilingual ? 'الإنجليزية يسارًا · العربية يمينًا' : 'العربية بعرض الصفحة';
}

function buildClauseEditor() {
  const d = getData();
  const sections = ['training','consultant'].includes(d.contractType) ? specialContent(d) : pageContent;
  const target = document.querySelector('#clauseFields');
  target.innerHTML = '';
  for (const [sectionIndex, section] of sections.entries()) {
    const arabic = splitBlocks(section.ar(d), section.arTitle, sectionIndex, 'ar', false);
    const english = splitBlocks(section.en(d), section.enTitle, sectionIndex, 'en', false);
    arabic.forEach((block, index) => {
      if (!block.startsWith('<h3')) return;
      const arWrap = document.createElement('div'); arWrap.innerHTML = block;
      const enWrap = document.createElement('div'); enWrap.innerHTML = english[index] || '';
      const card = document.createElement('div'); card.className = 'clause-edit-card';
      const heading = document.createElement('strong'); heading.textContent = arWrap.querySelector('h3')?.textContent || `بند ${index}`;
      const grid = document.createElement('div'); grid.className = 'edit-grid';
      for (const [lang, wrap, labelText] of [['ar',arWrap,'النص العربي'],['en',enWrap,'English text']]) {
        const label = document.createElement('label'); label.textContent = labelText;
        const area = document.createElement('textarea'); area.dataset.editKey = `${sectionIndex}:${index}:${lang}`;
        area.dir = lang === 'ar' ? 'rtl' : 'ltr';
        area.value = clauseOverrides[area.dataset.editKey] ?? wrap.querySelector('p')?.textContent ?? '';
        label.append(area); grid.append(label);
      }
      card.append(heading,grid); target.append(card);
    });
  }
}

function xml(value) { return String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;'); }
const wordNs = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const relationsNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageNs = 'http://schemas.openxmlformats.org/package/2006/relationships';

function wordParagraph(value, rtl = false, style = '') {
  const heading = style ? `<w:pStyle w:val="${style}"/>` : '';
  const direction = `<w:bidi w:val="${rtl ? 1 : 0}"/><w:jc w:val="${rtl ? 'right' : 'left'}"/>`;
  const run = line => `<w:r><w:rPr><w:rtl w:val="${rtl ? 1 : 0}"/></w:rPr><w:t xml:space="preserve">${xml(line)}</w:t></w:r>`;
  return `<w:p><w:pPr>${heading}${direction}</w:pPr>${String(value).split('\n').map(run).join('<w:r><w:br/></w:r>')}</w:p>`;
}

function wordTable(cells, widths, rtl = true) {
  const border = '<w:tblBorders><w:insideV w:val="single" w:sz="4" w:color="CCBFA4"/></w:tblBorders>';
  const grid = widths.map(width => `<w:gridCol w:w="${width}"/>`).join('');
  return `<w:tbl><w:tblPr>${rtl ? '<w:bidiVisual/>' : ''}<w:tblW w:w="${widths.reduce((sum,w)=>sum+w,0)}" w:type="dxa"/>${border}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${cells}</w:tbl>`;
}

function wordCell(contents, width) {
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${contents}</w:tc>`;
}

function wordRow(cells) {
  return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
}

function wordColumn(column, rtl, width) {
  const content = [...(column?.children || [])].map(node => {
    if (node.classList.contains('signature')) {
      const cellWidth = Math.floor((width - 160) / 2);
      const signatures = [...node.children].map(box => wordCell(
        [...box.children].map((line, index) => wordParagraph(line.textContent, rtl, index === 0 ? 'Heading2' : '')).join('') + wordParagraph('____________', rtl), cellWidth));
      return wordTable(wordRow(signatures), [cellWidth, cellWidth], rtl) + wordParagraph('', rtl);
    }
    const heading = node.matches('h2') ? 'Heading1' : node.matches('h3') ? 'Heading2' : '';
    const value = node.classList.contains('key-value')
      ? [...node.children].map(child => child.textContent).join(' — ') : node.innerText;
    return wordParagraph(value, rtl, heading);
  }).join('');
  return wordCell(content || wordParagraph('', rtl), width);
}

// Word does not consistently support WebP; normalize the user-provided logo to PNG.
async function wordLogo(source) {
  if (!source) return null;
  const img = new Image();
  img.src = source;
  await img.decode();
  if (!img.naturalWidth || !img.naturalHeight) throw new Error('Invalid logo image');
  const scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to prepare logo');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const base64 = canvas.toDataURL('image/png').split(',')[1];
  const fit = Math.min(740000 / canvas.width, 355600 / canvas.height);
  return {base64, cx: Math.round(canvas.width * fit), cy: Math.round(canvas.height * fit)};
}
function wordLogoDrawing(logo) {
  const {cx,cy} = logo;
  return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="1" name="Company logo"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Company logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
function wordHeaderTitle(value, rtl, size) {
  return `<w:p><w:pPr><w:bidi w:val="${rtl ? 1 : 0}"/><w:jc w:val="${rtl ? 'right' : 'left'}"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr><w:rtl w:val="${rtl ? 1 : 0}"/><w:b/><w:bCs/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xml(value)}</w:t></w:r></w:p>`;
}

async function downloadWord() {
  if (!validate()) return;
  if (typeof JSZip === 'undefined') { notify('تعذر تحميل أداة Word، أعد تحميل الصفحة'); return; }
  render();
  const d = getData();
  const bilingual = d.languageMode === 'bilingual';
  const width = bilingual ? 5200 : 10400;
  const rows = [];
  for (const row of pagesRoot.querySelectorAll('.content-row')) {
    rows.push(wordRow([
      wordColumn(row.querySelector('.contract-column.ar'), true, width),
      ...(bilingual ? [wordColumn(row.querySelector('.contract-column.en'), false, width)] : [])
    ]));
  }
  const translationRow = bilingual ? wordRow([wordCell(wordParagraph('', true), width), wordCell(wordParagraph(translation, true), width)]) : '';
  const widths = bilingual ? [width, width] : [width];
  const body = wordTable(translationRow + rows.join(''), widths);
  const title = pagesRoot.querySelector('.page-title strong').textContent;
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const documentXml = `${declaration}<w:document xmlns:w="${wordNs}" xmlns:r="${relationsNs}"><w:body>${body}<w:sectPr><w:headerReference w:type="first" r:id="rId1"/><w:footerReference w:type="default" r:id="rId2"/><w:footerReference w:type="first" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="720" w:bottom="850" w:left="720" w:header="260" w:footer="320" w:gutter="0"/><w:titlePg/><w:bidi/></w:sectPr></w:body></w:document>`;
  const englishTitle = pagesRoot.querySelector('.page-title span')?.textContent || '';
  const headerTitle = title + (d.contractNumber ? ' | ' + d.contractNumber : '');
  let logo = null;
  try { logo = await wordLogo(logoData); }
  catch { notify('تعذر إدراج الشعار في Word؛ اختر صورة صحيحة ثم أعد التنزيل.'); return; }
  const headerContent = logo
    ? `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="10400" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="9000"/><w:gridCol w:w="1400"/></w:tblGrid>${wordRow([wordCell(wordHeaderTitle(headerTitle,true,24) + (bilingual && englishTitle ? wordHeaderTitle(englishTitle,false,20) : ''),9000),wordCell(wordLogoDrawing(logo),1400)])}</w:tbl>`
    : wordHeaderTitle(headerTitle,true,24) + (bilingual && englishTitle ? wordHeaderTitle(englishTitle,false,20) : '');
  const header = `<w:hdr xmlns:w="${wordNs}" xmlns:r="${relationsNs}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${headerContent}</w:hdr>`;
  const footer = `<w:ftr xmlns:w="${wordNs}">${wordParagraph(disclaimer, true, 'FooterText')}${wordParagraph(profile,false,'FooterText')}<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`;
  const font = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
  const styles = `<w:styles xmlns:w="${wordNs}"><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="25" w:line="235" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[['Title',24],['Heading1',21],['Heading2',19],['FooterText',15]].map(([name,size]) => `<w:style w:type="paragraph" w:styleId="${name}"><w:name w:val="${name}"/><w:pPr><w:spacing w:before="0" w:after="22"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`).join('')}</w:styles>`;
  const zip = new JSZip();
  const parts = [['document','main'], ['header','header'], ['footer','footer'], ['styles','styles']];
  const overrides = parts.map(([name,type]) => `<Override PartName="/word/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${type === 'main' ? 'document.main' : type}+xml"/>`).join('');
  zip.file('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${logo ? '<Default Extension="png" ContentType="image/png"/>' : ''}${overrides}</Types>`);
  zip.file('_rels/.rels', `<Relationships xmlns="${packageNs}"><Relationship Id="rId1" Type="${relationsNs}/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file('word/_rels/document.xml.rels', `<Relationships xmlns="${packageNs}">${parts.slice(1).map(([name],i)=>`<Relationship Id="rId${i+1}" Type="${relationsNs}/${name}" Target="${name}.xml"/>`).join('')}</Relationships>`);
  for (const [name, value] of [['document',documentXml],['header',header],['footer',footer],['styles',styles]]) zip.file(`word/${name}.xml`, value);
  if (logo) {
    zip.file('word/media/company-logo.png', logo.base64, {base64:true});
    zip.file('word/_rels/header.xml.rels', `<Relationships xmlns="${packageNs}"><Relationship Id="rIdLogo" Type="${relationsNs}/image" Target="media/company-logo.png"/></Relationships>`);
  }
  const blob = await zip.generateAsync({type:'blob',compression:'DEFLATE'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = `عقد_${d.contractNumber || 'عمل'}.docx`; document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  notify('تم تنزيل ملف Word');
}

function populate(data) { Object.entries(data).forEach(([key, value]) => { const el = form.elements.namedItem(key); if (el) { if (el.type === 'checkbox') el.checked = Boolean(value); else el.value = value; } }); }
function notify(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(notify.t); notify.t = setTimeout(() => toast.classList.remove('show'), 2400); }

document.querySelector('#generateBtn').addEventListener('click', () => { if (!validate()) return; render(); document.querySelector('.preview-panel').scrollIntoView({ behavior: 'smooth' }); notify('تم تحديث المعاينة العربية والإنجليزية'); });
document.querySelector('#printBtn').addEventListener('click', async () => { if (!validate()) return; await document.fonts?.ready; render(); if (pagesRoot.classList.contains('has-print-overflow')) { notify('أحد البنود أطول من صفحة الطباعة. اختصره قبل الطباعة.'); return; } window.print(); });
document.querySelector('#wordBtn').addEventListener('click', downloadWord);
document.querySelector('#editClausesBtn').addEventListener('click', () => {
  const panel = document.querySelector('#clauseEditor'); panel.hidden = !panel.hidden;
  if (!panel.hidden) { buildClauseEditor(); panel.scrollIntoView({behavior:'smooth',block:'start'}); }
});
document.querySelector('#clauseFields').addEventListener('input', event => {
  const key = event.target.dataset.editKey; if (!key) return;
  if (event.target.value.trim()) clauseOverrides[key] = event.target.value; else delete clauseOverrides[key]; render();
});
document.querySelector('#restoreClausesBtn').addEventListener('click', () => { clauseOverrides = {}; buildClauseEditor(); render(); notify('تم استعادة نصوص البنود'); });
document.querySelector('#saveBtn').addEventListener('click', () => { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...getData(), logoData, clauseOverrides })); notify('تم حفظ البيانات والبنود على هذا الجهاز'); });
document.querySelector('#resetBtn').addEventListener('click', () => { if (!confirm('هل تريد مسح كل البيانات والعودة إلى المثال؟')) return; localStorage.removeItem(STORAGE_KEY); logoData = ''; clauseOverrides = {}; form.reset(); populate(defaults); render(); notify('تمت إعادة تعيين النموذج'); });
document.querySelector('#resetTopBtn').addEventListener('click', () => document.querySelector('#resetBtn').click());
document.querySelectorAll('[data-select-language]').forEach(button => button.addEventListener('click', () => {
  form.elements.namedItem('languageMode').value = button.dataset.selectLanguage;
  render();
  document.querySelector('#contractForm').scrollIntoView({behavior:'smooth',block:'start'});
  notify(button.dataset.selectLanguage === 'ar' ? 'تم اختيار عقد عربي بعرض الصفحة' : 'تم اختيار عقد عربي وإنجليزي بعمودين');
}));
document.querySelector('#logoInput').addEventListener('change', event => {
  const file = event.target.files[0]; if (!file) return;
  if (file.size > 2 * 1024 * 1024) { notify('حجم الشعار يجب ألا يزيد على 2MB'); event.target.value = ''; return; }
  const reader = new FileReader(); reader.onload = () => { logoData = reader.result; render(); notify('تمت إضافة الشعار'); }; reader.readAsDataURL(file);
});
form.addEventListener('input', event => {
  clearTimeout(form.renderTimer);
  const refresh = () => { render(); if (!document.querySelector('#clauseEditor').hidden) buildClauseEditor(); };
  if (event.target.name === 'contractType' || event.target.name === 'languageMode') refresh();
  else form.renderTimer = setTimeout(refresh, 250);
});

try { const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); if (stored) { populate(stored); form.elements.namedItem('probation').checked = Boolean(stored.probation); logoData = stored.logoData || ''; clauseOverrides = stored.clauseOverrides || {}; } else populate(defaults); } catch { populate(defaults); }
window.addEventListener('beforeprint', () => {
  const valid = validate();
  if (valid) render();
  document.body.classList.toggle('blocked-print', !valid || pagesRoot.classList.contains('has-print-overflow'));
});
window.addEventListener('afterprint', () => document.body.classList.remove('blocked-print'));
render();
if (document.fonts?.ready) document.fonts.ready.then(render);

