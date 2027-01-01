// 開刀房自建表單：只定義開刀房專屬區塊，其餘（機構基本資料 / 夜班津貼 / on call 值班 / 輻射防護 /
// 證照公假公費 / 勞動強度 / 職場安全 / 薪資與年資 / 整體評價）沿用 form-sections.js。
// 開刀房沒有「護病比」，改問一間刀房的護理人力配置；另問接刀晚刀超時、上台協助手術與職業危害。

import { initDepartmentForm } from './form-engine.js?v=2e0960a64c';
import {
  buildInstitutionSection,
  SHIFT_ALLOWANCE_SECTION,
  SALARY_SECTION,
  EVALUATION_SECTION,
  scale,
  certFields,
  ON_CALL_FIELDS,
  RADIATION_PROTECTION_FIELD,
  OVERTIME_SECTION,
  LATE_FINISH_FREQ,
  buildSafetySection,
} from './form-sections.js?v=2e0960a64c';

// 值班型態：三班輪值或白班＋輪值夜間刀，才問小夜／大夜津貼
const OR_SHIFTS = ['固定白班＋on call', '三班輪值', '白班＋輪值夜間刀', '固定白班，不需值班', '其他'];
const NIGHT_SHIFT_IF = { field: 'orShift', in: ['三班輪值', '白班＋輪值夜間刀'] };
const ALLOWANCE_FIELDS = SHIFT_ALLOWANCE_SECTION
  .filter((f) => /Allowance/.test(f.name || ''))
  .map((f) => ({ ...f, showIf: NIGHT_SHIFT_IF }));

const OR_FORM_SCHEMA = [
  ...buildInstitutionSection({
    unitNameHelp: '例：中央手術室、門診手術室、心臟外科手術室、恢復室（PAR）',
    jobTitleHelp: '例：N1、N2、N3、專科護理師、麻醉護理師',
  }),

  { section: '單位資訊' },
  { name: 'orRole', label: '主要工作角色', type: 'checkbox', required: true,
    options: ['刷手', '流動', '恢復室', '麻醉護理'], help: '可複選' },
  { name: 'orSpecialty', label: '主要負責的科別', type: 'checkbox', required: true,
    exclusive: ['不分科別'],
    options: ['不分科別', '一般外科', '心臟外科', '神經外科', '骨科', '婦產', '泌尿', '整形外科', '兒外', '眼科', '耳鼻喉', '移植', '其他'],
    help: '可複選；沒有分科、哪科都跟的話選「不分科別」' },
  { name: 'roomCount', label: '手術室間數', type: 'radio',
    options: ['5 間以下', '6-10 間', '11-20 間', '21 間以上', '不清楚'] },
  { name: 'dailyCases', label: '全院每日平均刀數', type: 'radio',
    options: ['20 台以下', '20-50 台', '50-100 台', '100 台以上', '不清楚'] },

  { section: '人力配置', intro: '開刀房沒有「護病比」，改問一間刀房常態配置的護理人力。' },
  { name: 'orStaffing', label: '一間刀房的常態護理配置', type: 'radio', required: true, layout: 'list',
    options: ['1 刷手＋1 流動', '只有 1 位刷手，兼流動', '1 位流動同時顧 2 間以上', '其他'],
    help: '一般刀的平常配置；大刀加派人力請看下一題' },
  { name: 'bigCaseScrub', label: '大刀會加派第 2 位刷手嗎', type: 'radio',
    options: ['通常會', '看情況', '不會', '無大刀'] },
  { name: 'crossSpecialty', label: '是否需要跨科輪刀', type: 'radio',
    options: ['固定科別', '跨 2-3 科', '全科都要會'] },
  { name: 'assistSurgery', label: '是否需在手術中擔任助手（拉鉤、縫合等）', type: 'radio',
    options: ['經常', '偶爾', '從不'], help: '外科醫師或住院醫師人力不足時，由護理人員上台協助' },

  { section: '班別與值班' },
  { name: 'orShift', label: '值班型態', type: 'radio', required: true, options: OR_SHIFTS },
  ...ALLOWANCE_FIELDS,
  ...ON_CALL_FIELDS,

  ...OVERTIME_SECTION,
  { name: 'lateCaseFreq', label: '因接刀或晚刀而延後下班的頻率', type: 'radio', required: true,
    options: LATE_FINISH_FREQ, help: '超過表定下班時間仍在台上或等接刀' },

  { section: '職業傷害與防護' },
  { name: 'radiationExposure', label: '手術中的輻射暴露（C-arm、術中透視等）', type: 'radio',
    options: ['幾乎每天', '每週數次', '偶爾', '幾乎沒有'] },
  RADIATION_PROTECTION_FIELD,
  { name: 'smokeEvacuation', label: '電燒煙霧是否有排煙設備', type: 'radio',
    options: ['每間都有且有使用', '有但不常用', '沒有', '不清楚'] },
  { name: 'sharpsInjury', label: '過去一年針扎或銳器傷', type: 'radio',
    options: ['沒有', '1 次', '2-3 次', '4 次以上'] },
  { name: 'standingBurden', label: '長時間站立造成的身體負擔', type: 'radio',
    options: scale('幾乎沒有', '非常吃力'), help: '例如腰背、腿部、足底痠痛' },

  { section: '專業訓練', intro: '手術全期護理訓練，以及 ACLS 等證照的考照與複訓。' },
  { name: 'trainingPeriod', label: '新人訓練期間（到可以獨立跟刀）', type: 'radio',
    options: ['1 個月內', '1-3 個月', '3-6 個月', '6 個月以上', '不一定'] },
  ...certFields('專業證照或訓練'),

  ...buildSafetySection(),

  ...SALARY_SECTION,
  ...EVALUATION_SECTION,
];

initDepartmentForm({ schema: OR_FORM_SCHEMA, draftKey: 'dform_draft_or' });
