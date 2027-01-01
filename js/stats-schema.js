// 自動產生：tools/build-stats-schema.mjs（來源：js/form-<類別>.js）。請勿手動修改。
// 統計摘要頁「各場域專屬題目」用：各類別自己的單選／複選題，依表單分區分組。
export const STATS_SCHEMA = {
 "ward": [
  {
   "section": "病房單位資訊",
   "fields": [
    {
     "key": "wardType",
     "label": "病房類型",
     "multi": false,
     "options": [
      "內科",
      "外科",
      "婦產科",
      "兒科",
      "安寧",
      "綜合（混合科）",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "護病比配置",
   "fields": [
    {
     "key": "dayShiftRatio",
     "label": "白班・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    },
    {
     "key": "dayPeakRatio",
     "label": "白班・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    },
    {
     "key": "eveningShiftRatio",
     "label": "小夜・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    },
    {
     "key": "eveningPeakRatio",
     "label": "小夜・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    },
    {
     "key": "nightShiftRatio",
     "label": "大夜・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    },
    {
     "key": "nightPeakRatio",
     "label": "大夜・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上"
     ]
    }
   ]
  },
  {
   "section": "輪班別與津貼",
   "fields": [
    {
     "key": "shiftSystem",
     "label": "班別",
     "multi": false,
     "options": [
      "三班制",
      "兩班制",
      "混合制"
     ]
    },
    {
     "key": "hasOnCall",
     "label": "是否有 on call 班",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    }
   ]
  },
  {
   "section": "人力與支援",
   "fields": [
    {
     "key": "leaderSupport",
     "label": "Leader／組長",
     "multi": false,
     "options": [
      "不佔床，需協助功能性護理",
      "不佔床，主責行政，少量協助功能性護理",
      "佔床（下來當主護），有空協助其他同事"
     ]
    },
    {
     "key": "nonNursingHelp",
     "label": "單位有無非護理人力（護佐、照服員、病房助理）可以協助照護工作？",
     "multi": false,
     "options": [
      "有",
      "無"
     ]
    },
    {
     "key": "nonNursingHelpShifts",
     "label": "哪些班別有非護理人力協助",
     "multi": true,
     "options": [
      "白班（D）",
      "小夜（E）",
      "大夜（N）"
     ],
     "conditional": true
    },
    {
     "key": "newbieIndependence",
     "label": "新人多久開始獨立照護",
     "multi": false,
     "options": [
      "1 個月內",
      "1-2 個月",
      "2-3 個月",
      "3 個月以上",
      "不一定"
     ]
    },
    {
     "key": "newbieNightShift",
     "label": "新人多久開始上夜班",
     "multi": false,
     "options": [
      "到職 3 個月內",
      "3-6 個月",
      "6-12 個月",
      "1 年以上",
      "不排夜班"
     ]
    }
   ]
  }
 ],
 "icu": [
  {
   "section": "加護病房資訊",
   "fields": [
    {
     "key": "bedbathFreq",
     "label": "Bedbath 頻率",
     "multi": false,
     "options": [
      "QD & PRN",
      "QOD & PRN",
      "其他"
     ]
    },
    {
     "key": "ppCareFreq",
     "label": "PP care 頻率",
     "multi": false,
     "options": [
      "QD & PRN",
      "QOD & PRN",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "護病比配置",
   "fields": [
    {
     "key": "dayShiftRatio",
     "label": "白班・常態護病比",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    },
    {
     "key": "dayPeakRatio",
     "label": "白班・最忙時",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    },
    {
     "key": "eveningShiftRatio",
     "label": "小夜・常態護病比",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    },
    {
     "key": "eveningPeakRatio",
     "label": "小夜・最忙時",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    },
    {
     "key": "nightShiftRatio",
     "label": "大夜・常態護病比",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    },
    {
     "key": "nightPeakRatio",
     "label": "大夜・最忙時",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "輪班別與津貼",
   "fields": [
    {
     "key": "shiftSystem",
     "label": "班別",
     "multi": false,
     "options": [
      "三班制",
      "兩班制",
      "混合制",
      "其他"
     ]
    },
    {
     "key": "hasOnCall",
     "label": "是否有 on call 班",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    }
   ]
  },
  {
   "section": "教育訓練與制度",
   "fields": [
    {
     "key": "icuTrainingRequired",
     "label": "是否硬性規定需 ICU Training",
     "multi": false,
     "options": [
      "是",
      "否",
      "不清楚"
     ]
    },
    {
     "key": "icuTrainingContract",
     "label": "ICU Training 是否需簽約受訓",
     "multi": false,
     "options": [
      "是",
      "否",
      "無 ICU Training"
     ]
    },
    {
     "key": "icuTrainingPeriod",
     "label": "ICU Training 受訓期間",
     "multi": false,
     "options": [
      "1 個月以內",
      "1-3 個月",
      "3-6 個月",
      "6 個月以上",
      "不一定／依個人進度",
      "無 ICU Training"
     ]
    },
    {
     "key": "promotionReport",
     "label": "進階制度",
     "multi": false,
     "options": [
      "自願參加、有加給",
      "自願參加、無加給",
      "強制要求、有加給",
      "強制要求、無加給",
      "無此制度"
     ]
    },
    {
     "key": "advancedTherapyTraining",
     "label": "CVVH／IABP／ECMO 是否派員受訓",
     "multi": true,
     "options": [
      "CVVH",
      "IABP",
      "ECMO"
     ]
    }
   ]
  }
 ],
 "er": [
  {
   "section": "急診單位資訊",
   "fields": [
    {
     "key": "erLevel",
     "label": "急救責任醫院等級",
     "multi": false,
     "options": [
      "重度級",
      "中度級",
      "一般級",
      "不清楚"
     ]
    },
    {
     "key": "erArea",
     "label": "主要輪值的區域",
     "multi": true,
     "options": [
      "檢傷",
      "急救區（復甦室）",
      "重症區",
      "一般診療區（內／外科）",
      "兒科急診",
      "留觀區",
      "急診加護（EICU）"
     ]
    },
    {
     "key": "fullBedThreshold",
     "label": "急診通報「滿床」的門檻標準／感受",
     "multi": false,
     "options": [
      "高（極嚴格／很難報滿）",
      "中",
      "低（容易通報滿床）",
      "不清楚"
     ]
    },
    {
     "key": "erCrowding",
     "label": "急診壅塞程度（病人等床滯留急診）",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  },
  {
   "section": "護病比配置（依區域）",
   "fields": [
    {
     "key": "criticalRatio",
     "label": "急救／重症區・常態",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "沒待過此區"
     ]
    },
    {
     "key": "criticalPeakRatio",
     "label": "急救／重症區・最忙時",
     "multi": false,
     "options": [
      "1:1",
      "1:2",
      "1:3",
      "1:4",
      "1:5 以上",
      "沒待過此區"
     ]
    },
    {
     "key": "observationRatio",
     "label": "留觀／一般診療區・常態",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "沒待過此區"
     ]
    },
    {
     "key": "observationPeakRatio",
     "label": "留觀／一般診療區・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "沒待過此區"
     ]
    },
    {
     "key": "triageRatio",
     "label": "檢傷站・尖峰時段每小時約檢傷幾位",
     "multi": false,
     "options": [
      "10 位以下",
      "10-20 位",
      "20-30 位",
      "30 位以上",
      "沒待過此區"
     ]
    }
   ]
  },
  {
   "section": "輪班別與津貼",
   "fields": [
    {
     "key": "shiftSystem",
     "label": "班別",
     "multi": false,
     "options": [
      "三班制",
      "兩班制",
      "混合制",
      "其他"
     ]
    },
    {
     "key": "hasOnCall",
     "label": "是否有 on call 班",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    },
    {
     "key": "erHazardPay",
     "label": "是否有急診特殊單位加給",
     "multi": false,
     "options": [
      "有",
      "無",
      "不清楚"
     ]
    }
   ]
  },
  {
   "section": "重症處置與分工",
   "fields": [
    {
     "key": "criticalTeam",
     "label": "特殊重症（CPR、主動脈剝離、急性心肌梗塞等）是否有專責主責人員或固定分工編組",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    }
   ]
  },
  {
   "section": "人力與支援",
   "fields": [
    {
     "key": "nonNursingHelp",
     "label": "單位有無非護理人力（護佐、照服員、病房助理）可以協助照護工作？",
     "multi": false,
     "options": [
      "有",
      "無"
     ]
    },
    {
     "key": "nonNursingHelpShifts",
     "label": "哪些班別有非護理人力協助",
     "multi": true,
     "options": [
      "白班（D）",
      "小夜（E）",
      "大夜（N）"
     ],
     "conditional": true
    },
    {
     "key": "newbieIndependence",
     "label": "新人多久開始獨立照護",
     "multi": false,
     "options": [
      "1 個月內",
      "1-2 個月",
      "2-3 個月",
      "3 個月以上",
      "不一定"
     ]
    },
    {
     "key": "newbieNightShift",
     "label": "新人多久開始上夜班",
     "multi": false,
     "options": [
      "到職 3 個月內",
      "3-6 個月",
      "6-12 個月",
      "1 年以上",
      "不排夜班"
     ]
    }
   ]
  },
  {
   "section": "急救證照與訓練",
   "fields": [
    {
     "key": "certLeave",
     "label": "考取或複訓急救證照是否給公假",
     "multi": false,
     "options": [
      "全程給公假",
      "僅部分給假",
      "需用自己休假（放假天去上課）"
     ]
    },
    {
     "key": "certFee",
     "label": "證照考照與受訓費用是否補助",
     "multi": false,
     "options": [
      "全額公費",
      "部分補助",
      "完全自費"
     ]
    }
   ]
  },
  {
   "section": "職場安全",
   "fields": [
    {
     "key": "violenceRiskFeeling",
     "label": "處理暴力事件時的危險感",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  }
 ],
 "or": [
  {
   "section": "單位資訊",
   "fields": [
    {
     "key": "orRole",
     "label": "主要工作角色",
     "multi": true,
     "options": [
      "刷手",
      "流動",
      "恢復室",
      "麻醉護理"
     ]
    },
    {
     "key": "orSpecialty",
     "label": "主要負責的科別",
     "multi": true,
     "options": [
      "不分科別",
      "一般外科",
      "心臟外科",
      "神經外科",
      "骨科",
      "婦產",
      "泌尿",
      "整形外科",
      "兒外",
      "眼科",
      "耳鼻喉",
      "移植",
      "其他"
     ]
    },
    {
     "key": "roomCount",
     "label": "手術室間數",
     "multi": false,
     "options": [
      "5 間以下",
      "6-10 間",
      "11-20 間",
      "21 間以上",
      "不清楚"
     ]
    },
    {
     "key": "dailyCases",
     "label": "全院每日平均刀數",
     "multi": false,
     "options": [
      "20 台以下",
      "20-50 台",
      "50-100 台",
      "100 台以上",
      "不清楚"
     ]
    }
   ]
  },
  {
   "section": "人力配置",
   "fields": [
    {
     "key": "orStaffing",
     "label": "一間刀房的常態護理配置",
     "multi": false,
     "options": [
      "1 刷手＋1 流動",
      "只有 1 位刷手，兼流動",
      "1 位流動同時顧 2 間以上",
      "其他"
     ]
    },
    {
     "key": "bigCaseScrub",
     "label": "大刀會加派第 2 位刷手嗎",
     "multi": false,
     "options": [
      "通常會",
      "看情況",
      "不會",
      "無大刀"
     ]
    },
    {
     "key": "crossSpecialty",
     "label": "是否需要跨科輪刀",
     "multi": false,
     "options": [
      "固定科別",
      "跨 2-3 科",
      "全科都要會"
     ]
    },
    {
     "key": "assistSurgery",
     "label": "是否需在手術中擔任助手（拉鉤、縫合等）",
     "multi": false,
     "options": [
      "經常",
      "偶爾",
      "從不"
     ]
    }
   ]
  },
  {
   "section": "班別與值班",
   "fields": [
    {
     "key": "orShift",
     "label": "值班型態",
     "multi": false,
     "options": [
      "固定白班＋on call",
      "三班輪值",
      "白班＋輪值夜間刀",
      "固定白班，不需值班",
      "其他"
     ]
    },
    {
     "key": "onCallRequired",
     "label": "是否需要 on call",
     "multi": false,
     "options": [
      "需要",
      "不需要"
     ]
    },
    {
     "key": "onCallFreq",
     "label": "每月 on call 幾次",
     "multi": false,
     "options": [
      "1-4 次",
      "5-8 次",
      "9-12 次",
      "13 次以上"
     ],
     "conditional": true
    },
    {
     "key": "onCallCallback",
     "label": "On call 時被叫回院的頻率",
     "multi": false,
     "options": [
      "幾乎每次都被叫回",
      "經常",
      "偶爾",
      "很少"
     ],
     "conditional": true
    },
    {
     "key": "onCallArrival",
     "label": "被叫回時要在幾分鐘內到院",
     "multi": false,
     "options": [
      "15 分鐘內",
      "30 分鐘內",
      "60 分鐘內",
      "沒有規定"
     ],
     "conditional": true
    },
    {
     "key": "onCallPay",
     "label": "未出勤（沒被叫回）的值班費",
     "multi": false,
     "options": [
      "無",
      "200-250 元",
      "250-300 元",
      "300 元以上",
      "其他"
     ],
     "conditional": true
    },
    {
     "key": "restInterval11h",
     "label": "被叫回出勤後，到下次上班之間有 11 小時間隔嗎",
     "multi": false,
     "options": [
      "有",
      "無"
     ],
     "conditional": true
    },
    {
     "key": "nextDayAfterCall",
     "label": "半夜被叫回後，隔天是否照常上班",
     "multi": false,
     "options": [
      "照常上班",
      "可晚到或補休",
      "隔天休假",
      "視情況"
     ],
     "conditional": true
    }
   ]
  },
  {
   "section": "勞動強度",
   "fields": [
    {
     "key": "lateCaseFreq",
     "label": "因接刀或晚刀而延後下班的頻率",
     "multi": false,
     "options": [
      "幾乎每天",
      "每週 3-4 次",
      "每週 1-2 次",
      "很少或幾乎不"
     ]
    }
   ]
  },
  {
   "section": "職業傷害與防護",
   "fields": [
    {
     "key": "radiationExposure",
     "label": "手術中的輻射暴露（C-arm、術中透視等）",
     "multi": false,
     "options": [
      "幾乎每天",
      "每週數次",
      "偶爾",
      "幾乎沒有"
     ]
    },
    {
     "key": "radiationProtection",
     "label": "防護裝備是否充足（鉛衣、鉛眼鏡、甲狀腺護具）",
     "multi": false,
     "options": [
      "充足且合身",
      "有但不足或老舊",
      "幾乎沒有",
      "不適用"
     ]
    },
    {
     "key": "smokeEvacuation",
     "label": "電燒煙霧是否有排煙設備",
     "multi": false,
     "options": [
      "每間都有且有使用",
      "有但不常用",
      "沒有",
      "不清楚"
     ]
    },
    {
     "key": "sharpsInjury",
     "label": "過去一年針扎或銳器傷",
     "multi": false,
     "options": [
      "沒有",
      "1 次",
      "2-3 次",
      "4 次以上"
     ]
    },
    {
     "key": "standingBurden",
     "label": "長時間站立造成的身體負擔",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  },
  {
   "section": "專業訓練",
   "fields": [
    {
     "key": "trainingPeriod",
     "label": "新人訓練期間（到可以獨立跟刀）",
     "multi": false,
     "options": [
      "1 個月內",
      "1-3 個月",
      "3-6 個月",
      "6 個月以上",
      "不一定"
     ]
    },
    {
     "key": "certLeave",
     "label": "考取或複訓專業證照或訓練是否給公假",
     "multi": false,
     "options": [
      "全程給公假",
      "僅部分給假",
      "需用自己休假（放假天去上課）"
     ]
    },
    {
     "key": "certFee",
     "label": "證照考照與受訓費用是否補助",
     "multi": false,
     "options": [
      "全額公費",
      "部分補助",
      "完全自費"
     ]
    }
   ]
  }
 ],
 "special": [
  {
   "section": "單位資訊",
   "fields": [
    {
     "key": "specialType",
     "label": "單位類型",
     "multi": false,
     "options": [
      "心導管室",
      "電燒室 (EP Lab)",
      "內視鏡室",
      "血管攝影室",
      "介入治療中心",
      "高壓氧",
      "其他"
     ]
    },
    {
     "key": "specialRole",
     "label": "主要負責的工作",
     "multi": true,
     "options": [
      "刷手",
      "流動",
      "鎮靜／麻醉監測",
      "術前準備與衛教",
      "術後恢復照護",
      "其他"
     ]
    },
    {
     "key": "dailyCases",
     "label": "單位每日平均案件數",
     "multi": false,
     "options": [
      "10 件以下",
      "10-20 件",
      "20-40 件",
      "40 件以上",
      "不清楚"
     ]
    }
   ]
  },
  {
   "section": "人力配置",
   "fields": [
    {
     "key": "staffPerCase",
     "label": "一檯檢查／介入配置幾位護理人員",
     "multi": false,
     "options": [
      "1 位",
      "2 位",
      "3 位以上",
      "不固定",
      "不適用"
     ]
    },
    {
     "key": "multiRoom",
     "label": "是否需要同時兼顧多間檢查室／多檯",
     "multi": false,
     "options": [
      "經常",
      "偶爾",
      "不會"
     ]
    }
   ]
  },
  {
   "section": "On call 值班",
   "fields": [
    {
     "key": "shiftPattern",
     "label": "輪班型態",
     "multi": false,
     "options": [
      "固定白班",
      "白班＋小夜",
      "三班",
      "其他"
     ]
    },
    {
     "key": "onCallRequired",
     "label": "是否需要 on call",
     "multi": false,
     "options": [
      "需要",
      "不需要"
     ]
    },
    {
     "key": "onCallFreq",
     "label": "每月 on call 幾次",
     "multi": false,
     "options": [
      "1-4 次",
      "5-8 次",
      "9-12 次",
      "13 次以上"
     ],
     "conditional": true
    },
    {
     "key": "onCallCallback",
     "label": "On call 時被叫回院的頻率",
     "multi": false,
     "options": [
      "幾乎每次都被叫回",
      "經常",
      "偶爾",
      "很少"
     ],
     "conditional": true
    },
    {
     "key": "onCallArrival",
     "label": "被叫回時要在幾分鐘內到院",
     "multi": false,
     "options": [
      "15 分鐘內",
      "30 分鐘內",
      "60 分鐘內",
      "沒有規定"
     ],
     "conditional": true
    },
    {
     "key": "onCallPay",
     "label": "未出勤（沒被叫回）的值班費",
     "multi": false,
     "options": [
      "無",
      "200-250 元",
      "250-300 元",
      "300 元以上",
      "其他"
     ],
     "conditional": true
    },
    {
     "key": "restInterval11h",
     "label": "被叫回出勤後，到下次上班之間有 11 小時間隔嗎",
     "multi": false,
     "options": [
      "有",
      "無"
     ],
     "conditional": true
    },
    {
     "key": "nextDayAfterCall",
     "label": "半夜被叫回後，隔天是否照常上班",
     "multi": false,
     "options": [
      "照常上班",
      "可晚到或補休",
      "隔天休假",
      "視情況"
     ],
     "conditional": true
    }
   ]
  },
  {
   "section": "輻射與職業安全",
   "fields": [
    {
     "key": "radiationExposure",
     "label": "工作中的輻射暴露",
     "multi": false,
     "options": [
      "幾乎每天",
      "每週數次",
      "偶爾",
      "無（如內視鏡、高壓氧）"
     ]
    },
    {
     "key": "radiationProtection",
     "label": "防護裝備是否充足（鉛衣、鉛眼鏡、甲狀腺護具）",
     "multi": false,
     "options": [
      "充足且合身",
      "有但不足或老舊",
      "幾乎沒有",
      "不適用"
     ]
    },
    {
     "key": "dosimeter",
     "label": "是否配戴劑量計並定期告知讀數",
     "multi": false,
     "options": [
      "有配戴，定期告知",
      "有配戴，但沒告知結果",
      "沒有配戴",
      "不適用"
     ]
    },
    {
     "key": "radiationHealthCheck",
     "label": "是否有輻射工作人員特殊健康檢查",
     "multi": false,
     "options": [
      "有",
      "無",
      "不清楚",
      "不適用"
     ]
    },
    {
     "key": "radiationPay",
     "label": "是否有輻射／危險加給",
     "multi": false,
     "options": [
      "有",
      "無",
      "不清楚"
     ]
    },
    {
     "key": "leadApronBurden",
     "label": "長時間穿鉛衣造成的身體負擔",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  },
  {
   "section": "專業訓練",
   "fields": [
    {
     "key": "trainingPeriod",
     "label": "新人訓練期間（到可以獨立跟檯）",
     "multi": false,
     "options": [
      "1 個月內",
      "1-3 個月",
      "3-6 個月",
      "6 個月以上",
      "不一定"
     ]
    },
    {
     "key": "certLeave",
     "label": "考取或複訓專業證照或訓練是否給公假",
     "multi": false,
     "options": [
      "全程給公假",
      "僅部分給假",
      "需用自己休假（放假天去上課）"
     ]
    },
    {
     "key": "certFee",
     "label": "證照考照與受訓費用是否補助",
     "multi": false,
     "options": [
      "全額公費",
      "部分補助",
      "完全自費"
     ]
    }
   ]
  }
 ],
 "psych": [
  {
   "section": "精神科單位資訊",
   "fields": [
    {
     "key": "psychHospitalKind",
     "label": "醫院屬性",
     "multi": false,
     "options": [
      "綜合醫院精神科",
      "精神專科醫院"
     ]
    },
    {
     "key": "psychTeachingHospital",
     "label": "是否為教學醫院",
     "multi": false,
     "options": [
      "是",
      "否",
      "不清楚"
     ]
    },
    {
     "key": "psychType",
     "label": "病房類型",
     "multi": false,
     "options": [
      "急性一般",
      "急性兒童青少年",
      "急性老年",
      "急性成癮",
      "慢性",
      "精神科加護",
      "精神科急診",
      "日間照護",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "護病比配置",
   "fields": [
    {
     "key": "dayShiftRatio",
     "label": "白班・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    },
    {
     "key": "dayPeakRatio",
     "label": "白班・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    },
    {
     "key": "eveningShiftRatio",
     "label": "小夜・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    },
    {
     "key": "eveningPeakRatio",
     "label": "小夜・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    },
    {
     "key": "nightShiftRatio",
     "label": "大夜・常態護病比",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    },
    {
     "key": "nightPeakRatio",
     "label": "大夜・最忙時",
     "multi": false,
     "options": [
      "1:6 以下",
      "1:7-8",
      "1:9-10",
      "1:11-12",
      "1:13-15",
      "1:16-17",
      "1:18-19",
      "1:20 以上",
      "無此班別"
     ]
    }
   ]
  },
  {
   "section": "輪班別與津貼",
   "fields": [
    {
     "key": "shiftSystem",
     "label": "班別",
     "multi": false,
     "options": [
      "三班制",
      "兩班制",
      "混合制"
     ]
    },
    {
     "key": "hasOnCall",
     "label": "是否有 on call 班",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    },
    {
     "key": "psychHazardPay",
     "label": "是否有精神科危險／特殊加給",
     "multi": false,
     "options": [
      "有",
      "無",
      "不清楚"
     ]
    }
   ]
  },
  {
   "section": "人力與支援",
   "fields": [
    {
     "key": "nonNursingHelp",
     "label": "單位有無非護理人力（護佐、照服員、病房助理）可以協助照護工作？",
     "multi": false,
     "options": [
      "有",
      "無"
     ]
    },
    {
     "key": "nonNursingHelpShifts",
     "label": "哪些班別有非護理人力協助",
     "multi": true,
     "options": [
      "白班（D）",
      "小夜（E）",
      "大夜（N）"
     ],
     "conditional": true
    },
    {
     "key": "newbieIndependence",
     "label": "新人多久開始獨立照護",
     "multi": false,
     "options": [
      "1 個月內",
      "1-2 個月",
      "2-3 個月",
      "3 個月以上",
      "不一定"
     ]
    },
    {
     "key": "newbieNightShift",
     "label": "新人多久開始上夜班",
     "multi": false,
     "options": [
      "到職 3 個月內",
      "3-6 個月",
      "6-12 個月",
      "1 年以上",
      "不排夜班"
     ]
    }
   ]
  },
  {
   "section": "勞動強度",
   "fields": [
    {
     "key": "adminBurden",
     "label": "臨床行政業務負擔",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  },
  {
   "section": "共病照護",
   "fields": [
    {
     "key": "medicalComorbidity",
     "label": "收治合併內外科疾病病人的頻率",
     "multi": false,
     "options": [
      "總是",
      "經常",
      "偶爾",
      "很少",
      "幾乎沒有"
     ]
    },
    {
     "key": "tubeCare",
     "label": "有照護下列管路的病人",
     "multi": true,
     "options": [
      "鼻胃管",
      "導尿管",
      "氣切管",
      "其他"
     ]
    },
    {
     "key": "medicalPhysician",
     "label": "內外科醫師支援",
     "multi": false,
     "options": [
      "院內有內外科醫師",
      "定期駐診",
      "僅能會診／轉外院",
      "無"
     ]
    },
    {
     "key": "transferDifficulty",
     "label": "病人後送困難度",
     "multi": false,
     "options": [
      "1",
      "2",
      "3",
      "4",
      "5"
     ]
    }
   ]
  },
  {
   "section": "職場安全",
   "fields": [
    {
     "key": "incidentFreq",
     "label": "過去一個月病房發生自傷／自殺／逃跑事件",
     "multi": false,
     "options": [
      "無",
      "1-2 次",
      "3-5 次",
      "6 次以上"
     ]
    }
   ]
  },
  {
   "section": "硬體環境",
   "fields": [
    {
     "key": "protectionRoomCount",
     "label": "保護室（可約束隔離空間）數量",
     "multi": false,
     "options": [
      "0",
      "1",
      "2",
      "3 間以上"
     ]
    }
   ]
  }
 ],
 "clinic": [
  {
   "section": "診所資訊",
   "fields": [
    {
     "key": "clinicSpecialty",
     "label": "診所科別",
     "multi": false,
     "options": [
      "家醫／一般內科",
      "小兒科",
      "耳鼻喉科",
      "皮膚科",
      "婦產科",
      "眼科",
      "骨科／復健",
      "身心科",
      "泌尿／腸胃",
      "醫美",
      "洗腎診所",
      "牙科",
      "中醫",
      "健檢",
      "其他"
     ]
    },
    {
     "key": "clinicPayerType",
     "label": "健保／自費",
     "multi": false,
     "options": [
      "健保特約為主",
      "自費為主（如醫美）",
      "兩者皆有"
     ]
    },
    {
     "key": "clinicScale",
     "label": "護理人力規模",
     "multi": false,
     "options": [
      "只有我一人",
      "2–3 人",
      "4 人以上"
     ]
    }
   ]
  },
  {
   "section": "業務內容",
   "fields": [
    {
     "key": "clinicDuties",
     "label": "主要業務",
     "multi": true,
     "options": [
      "跟診協助",
      "批價／掛號／櫃檯",
      "給藥／藥品調劑協助",
      "注射／抽血",
      "傷口換藥／小手術協助",
      "疫苗接種",
      "醫美療程協助",
      "衛教",
      "進貨／庫存／藥械管理",
      "健保申報／行政",
      "環境清潔／消毒",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "班別與工時",
   "fields": [
    {
     "key": "clinicShift",
     "label": "看診時段／班別",
     "multi": false,
     "options": [
      "純早診",
      "早＋午診",
      "早＋午＋晚診",
      "含夜診",
      "週末門診輪值",
      "其他"
     ]
    },
    {
     "key": "twelveHourShift",
     "label": "會不會排 12 小時班",
     "multi": false,
     "options": [
      "不會",
      "有時",
      "常態"
     ]
    },
    {
     "key": "dailyPatients",
     "label": "每日看診人次",
     "multi": false,
     "options": [
      "30 以下",
      "30–60",
      "60–100",
      "100–150",
      "150 以上"
     ]
    },
    {
     "key": "splitShiftDays",
     "label": "平均每週被安排兩頭班的天數",
     "multi": false,
     "options": [
      "無",
      "偶爾（平均每週未滿 1 天）",
      "1～2 天",
      "3～4 天",
      "5 天以上"
     ]
    },
    {
     "key": "splitShiftGap",
     "label": "兩頭班中間的空班時間",
     "multi": false,
     "options": [
      "未滿 2 小時",
      "2 小時以上，未滿 4 小時",
      "4 小時以上"
     ],
     "conditional": true
    },
    {
     "key": "splitShiftFreedom",
     "label": "空班期間是否可自由支配時間？",
     "multi": false,
     "options": [
      "可自由離開，無須待命",
      "可離開，但須待命",
      "不可自由離開診所"
     ],
     "conditional": true
    }
   ]
  },
  {
   "section": "勞動權益",
   "fields": [
    {
     "key": "laborInsurance",
     "label": "勞健保投保",
     "multi": false,
     "options": [
      "有，足額投保",
      "有，但以多報少",
      "無"
     ]
    },
    {
     "key": "overtimePayCalc",
     "label": "加班費計算方式",
     "multi": false,
     "options": [
      "依勞基法",
      "工時水庫（總時數）",
      "不清楚"
     ]
    },
    {
     "key": "holidayCompliance",
     "label": "國定假日出勤補假／加倍",
     "multi": false,
     "options": [
      "依法給",
      "部分",
      "無／不清楚"
     ]
    },
    {
     "key": "annualLeave",
     "label": "特休給假",
     "multi": false,
     "options": [
      "依法給足",
      "打折",
      "幾乎無"
     ]
    }
   ]
  },
  {
   "section": "職場安全",
   "fields": [
    {
     "key": "patientComplaints",
     "label": "被申訴頻率",
     "multi": false,
     "options": [
      "經常",
      "偶爾",
      "罕見",
      "幾乎沒有"
     ]
    }
   ]
  },
  {
   "section": "薪資與年資",
   "fields": [
    {
     "key": "salaryStructure",
     "label": "薪資結構",
     "multi": false,
     "options": [
      "固定月薪",
      "月薪＋看診量／獎金",
      "時薪",
      "其他"
     ]
    }
   ]
  }
 ],
 "dialysis": [
  {
   "section": "透析單位資訊",
   "fields": [
    {
     "key": "dialysisType",
     "label": "透析類別",
     "multi": false,
     "options": [
      "血液透析",
      "腹膜透析",
      "兩者皆有"
     ]
    }
   ]
  },
  {
   "section": "人力配置",
   "fields": [
    {
     "key": "hdRatio",
     "label": "HD・常態護病比",
     "multi": false,
     "options": [
      "1:3",
      "1:4",
      "1:5",
      "1:6",
      "1:7 以上",
      "不適用",
      "其他"
     ]
    },
    {
     "key": "hdPeakRatio",
     "label": "HD・最忙時",
     "multi": false,
     "options": [
      "1:3",
      "1:4",
      "1:5",
      "1:6",
      "1:7 以上",
      "不適用",
      "其他"
     ]
    },
    {
     "key": "pdCount",
     "label": "PD・常態護病比",
     "multi": false,
     "options": [
      "1:20 以下",
      "1:20-35",
      "1:35-55",
      "1:55 以上",
      "不適用",
      "其他"
     ]
    },
    {
     "key": "pdPeakRatio",
     "label": "PD・最忙時",
     "multi": false,
     "options": [
      "1:20 以下",
      "1:20-35",
      "1:35-55",
      "1:55 以上",
      "不適用",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "On call 值班",
   "fields": [
    {
     "key": "shiftPattern",
     "label": "輪班型態",
     "multi": false,
     "options": [
      "固定白班",
      "白班＋小夜",
      "三班",
      "其他"
     ]
    },
    {
     "key": "onCallRequired",
     "label": "是否需要 on call",
     "multi": false,
     "options": [
      "需要",
      "不需要"
     ]
    },
    {
     "key": "onCallFreq",
     "label": "每月 on call 幾次",
     "multi": false,
     "options": [
      "1-4 次",
      "5-8 次",
      "9-12 次",
      "13 次以上"
     ],
     "conditional": true
    },
    {
     "key": "onCallCallback",
     "label": "On call 時被叫回院的頻率",
     "multi": false,
     "options": [
      "幾乎每次都被叫回",
      "經常",
      "偶爾",
      "很少"
     ],
     "conditional": true
    },
    {
     "key": "onCallArrival",
     "label": "被叫回時要在幾分鐘內到院",
     "multi": false,
     "options": [
      "15 分鐘內",
      "30 分鐘內",
      "60 分鐘內",
      "沒有規定"
     ],
     "conditional": true
    },
    {
     "key": "onCallPay",
     "label": "未出勤（沒被叫回）的值班費",
     "multi": false,
     "options": [
      "無",
      "200-250 元",
      "250-300 元",
      "300 元以上",
      "其他"
     ],
     "conditional": true
    },
    {
     "key": "restInterval11h",
     "label": "被叫回出勤後，到下次上班之間有 11 小時間隔嗎",
     "multi": false,
     "options": [
      "有",
      "無"
     ],
     "conditional": true
    },
    {
     "key": "nextDayAfterCall",
     "label": "半夜被叫回後，隔天是否照常上班",
     "multi": false,
     "options": [
      "照常上班",
      "可晚到或補休",
      "隔天休假",
      "視情況"
     ],
     "conditional": true
    }
   ]
  },
  {
   "section": "業務內容",
   "fields": [
    {
     "key": "workDuties",
     "label": "業務內容",
     "multi": true,
     "options": [
      "病人抽血",
      "病人輸血",
      "病人給藥",
      "搬運病人量體重",
      "BCM 量測",
      "紅外線理療協助",
      "其他"
     ]
    }
   ]
  }
 ],
 "outpatient": [
  {
   "section": "門診資訊",
   "fields": [
    {
     "key": "clinicsPerNurse",
     "label": "一次顧幾個門診",
     "multi": false,
     "options": [
      "1 診",
      "2 診",
      "3 診",
      "4 診以上"
     ]
    },
    {
     "key": "weeklyPatients",
     "label": "就診人數週平均",
     "multi": false,
     "options": [
      "300 以下",
      "300-600",
      "600-900",
      "900-1200",
      "1200 以上"
     ]
    }
   ]
  },
  {
   "section": "班別與工時",
   "fields": [
    {
     "key": "shiftType",
     "label": "班別",
     "multi": false,
     "options": [
      "純早診（日班）",
      "早診＋午診",
      "含夜診",
      "輪班制",
      "其他"
     ]
    },
    {
     "key": "pShift",
     "label": "P 班（PRN／需要時才上班）",
     "multi": false,
     "options": [
      "是（PRN，需要時才上班）",
      "否（固定班表）",
      "部分 PRN"
     ]
    },
    {
     "key": "clinicOvertimeWeekly",
     "label": "門診逾時週平均",
     "multi": false,
     "options": [
      "幾乎每天",
      "每週 3-4 次",
      "每週 1-2 次",
      "很少或幾乎不"
     ]
    }
   ]
  },
  {
   "section": "職場安全",
   "fields": [
    {
     "key": "patientComplaints",
     "label": "被申訴頻率",
     "multi": false,
     "options": [
      "經常",
      "偶爾",
      "罕見",
      "幾乎沒有"
     ]
    }
   ]
  },
  {
   "section": "薪資與年資",
   "fields": [
    {
     "key": "salaryGrowth",
     "label": "薪資是否依年資增加",
     "multi": false,
     "options": [
      "有明確調薪制度",
      "有但幅度小",
      "幾乎不調",
      "不清楚"
     ]
    }
   ]
  }
 ],
 "other": [
  {
   "section": "職場屬性",
   "fields": [
    {
     "key": "workplaceType",
     "label": "職場類型",
     "multi": false,
     "options": [
      "專科護理師",
      "特護",
      "職護／廠護",
      "居家護理",
      "長照機構／護理之家",
      "學校護理師",
      "月子中心",
      "藥廠／醫材（MSL/CRA/CRC）",
      "公共衛生／衛生所",
      "其他特殊病房／科室",
      "其他"
     ]
    },
    {
     "key": "practiceRegistration",
     "label": "是否需執業登記",
     "multi": false,
     "options": [
      "需要",
      "不需要",
      "不清楚"
     ]
    },
    {
     "key": "otherCerts",
     "label": "護理師以外的其他證書／資格",
     "multi": true,
     "options": [
      "專科護理師證書",
      "廠護／職業衛生護理",
      "個案管理師",
      "IBCLC 國際泌乳顧問",
      "長照相關證照",
      "BLS／ACLS 等急救",
      "無",
      "其他"
     ]
    },
    {
     "key": "certRequired",
     "label": "上述其他資格是否為此工作必備條件",
     "multi": false,
     "options": [
      "是，必備",
      "否，加分用",
      "不適用"
     ]
    }
   ]
  },
  {
   "section": "值班制度",
   "fields": [
    {
     "key": "scheduleSystem",
     "label": "排班制度",
     "multi": false,
     "options": [
      "見紅休（週休二日＋國定假日）",
      "排班制（輪班）",
      "其他"
     ]
    },
    {
     "key": "shiftPattern",
     "label": "輪班型態",
     "multi": false,
     "options": [
      "固定白班",
      "白班＋小夜",
      "三班",
      "其他"
     ]
    }
   ]
  },
  {
   "section": "業務內容",
   "fields": [
    {
     "key": "fieldWork",
     "label": "是否需外出值勤",
     "multi": false,
     "options": [
      "是",
      "否"
     ]
    }
   ]
  }
 ]
};
