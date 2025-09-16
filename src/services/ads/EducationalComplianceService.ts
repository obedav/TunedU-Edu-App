import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AdComplianceFilter,
  AdCategory,
  AdContext,
  AdPlacement,
} from '../../types/ads';
import { ExamType } from '../../types/exam';

export class EducationalComplianceService {
  private complianceRules: AdComplianceFilter = {
    allowedContentTypes: [
      'educational_technology',
      'study_materials',
      'university_programs',
      'career_guidance',
      'skill_development',
      'language_learning',
      'academic_support',
      'student_services',
      'educational_software',
      'online_courses',
      'tutoring_services',
      'scholarship_programs',
      'exam_preparation',
      'textbooks_materials',
      'scientific_calculators',
      'laptop_tablets_education',
    ],
    blockedAdvertisers: [
      'gambling',
      'alcohol',
      'tobacco',
      'adult_content',
      'violent_games',
      'cryptocurrency_trading',
      'get_rich_quick',
      'unaccredited_institutions',
      'fake_certificates',
      'academic_cheating',
      'essay_writing_services',
      'exam_malpractice',
    ],
    ageAppropriate: true,
    educationalOnly: false, // Allow some general content
    nigerianContentPreference: true,
  };

  private nigerianEducationalInstitutions = [
    'university-of-lagos',
    'university-of-ibadan',
    'ahmadu-bello-university',
    'university-of-nigeria-nsukka',
    'obafemi-awolowo-university',
    'covenant-university',
    'babcock-university',
    'landmark-university',
    'american-university-nigeria',
    'bowen-university',
    'lead-city-university',
    'crawford-university',
    'redeemers-university',
    'pan-atlantic-university',
    'afe-babalola-university',
  ];

  private approvedEducationalBrands = [
    'jamb-official',
    'waec-official',
    'neco-official',
    'myschool-ng',
    'prepclass',
    'schoolng',
    'kofa-study',
    'studypool-ng',
    'unilag-distance-learning',
    'noun-nigeria',
    'british-council-nigeria',
    'cambridge-assessment',
    'pearson-education',
    'macmillan-education',
    'longman-nigeria',
    'evans-brothers',
    'university-press-plc',
    'learn-africa',
    'africana-first-publishers',
  ];

  private studentAppropriateCategories: AdCategory[] = [
    'educational',
    'university',
    'career',
    'study_materials',
    'technology',
  ];

  async validateAdContent(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    context: AdContext,
    placement: AdPlacement
  ): Promise<{
    isCompliant: boolean;
    reasons: string[];
    score: number; // 0-100 compliance score
    recommendations: string[];
  }> {
    const reasons: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    // Check blocked advertisers
    const isBlocked = this.complianceRules.blockedAdvertisers.some(blocked =>
      adContent.advertiserId.toLowerCase().includes(blocked) ||
      adContent.keywords.some(keyword => keyword.toLowerCase().includes(blocked))
    );

    if (isBlocked) {
      reasons.push('Advertiser or content contains blocked terms');
      score -= 50;
    }

    // Check content type appropriateness
    if (!this.complianceRules.allowedContentTypes.includes(adContent.contentType)) {
      reasons.push(`Content type '${adContent.contentType}' not in approved list`);
      score -= 30;
      recommendations.push('Consider educational or academic content types');
    }

    // Check age appropriateness
    if (this.complianceRules.ageAppropriate) {
      const ageAppropriateScore = this.checkAgeAppropriateness(adContent, context);
      if (ageAppropriateScore < 80) {
        reasons.push('Content may not be age-appropriate for students');
        score -= 20;
        recommendations.push('Ensure content is suitable for 16-25 age group');
      }
    }

    // Check educational relevance
    const educationalRelevance = this.checkEducationalRelevance(adContent, context);
    if (educationalRelevance < 60) {
      reasons.push('Content has low educational relevance');
      score -= 15;
      recommendations.push('Focus on educational, career, or academic content');
    }

    // Check Nigerian context preference
    if (this.complianceRules.nigerianContentPreference) {
      const nigerianRelevance = this.checkNigerianRelevance(adContent, context);
      if (nigerianRelevance < 50) {
        reasons.push('Content has low Nigerian educational context relevance');
        score -= 10;
        recommendations.push('Consider Nigerian institutions, JAMB/WAEC/NECO relevance');
      }
    }

    // Check exam-specific compliance
    const examCompliance = this.checkExamSpecificCompliance(adContent, context);
    if (examCompliance < 70) {
      reasons.push(`Content has low relevance to ${context.examType} exam context`);
      score -= 15;
      recommendations.push(`Ensure content aligns with ${context.examType} exam preparation needs`);
    }

    // Check placement appropriateness
    const placementScore = this.checkPlacementAppropriateness(adContent, placement, context);
    if (placementScore < 60) {
      reasons.push(`Content not suitable for ${placement} placement`);
      score -= 10;
      recommendations.push(`Optimize content for ${placement} context`);
    }

    score = Math.max(0, score);
    const isCompliant = score >= 70 && !isBlocked;

    return {
      isCompliant,
      reasons,
      score,
      recommendations,
    };
  }

  private checkAgeAppropriateness(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    context: AdContext
  ): number {
    let score = 100;

    // Check for inappropriate keywords
    const inappropriateKeywords = [
      'dating', 'romance', 'mature', 'adult', 'casino', 'betting',
      'loans', 'credit', 'debt', 'financial_stress',
    ];

    const hasInappropriate = adContent.keywords.some(keyword =>
      inappropriateKeywords.some(inappropriate =>
        keyword.toLowerCase().includes(inappropriate)
      )
    );

    if (hasInappropriate) {
      score -= 40;
    }

    // Check target audience alignment
    const studentAudiences = ['students', 'teenagers', 'young_adults', 'exam_candidates'];
    const hasStudentTargeting = adContent.targetAudience.some(audience =>
      studentAudiences.some(student => audience.toLowerCase().includes(student))
    );

    if (hasStudentTargeting) {
      score += 20;
    } else {
      score -= 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  private checkEducationalRelevance(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    context: AdContext
  ): number {
    let score = 0;

    // Check category relevance
    if (this.studentAppropriateCategories.includes(adContent.category)) {
      score += 40;
    }

    // Check for educational keywords
    const educationalKeywords = [
      'education', 'learning', 'study', 'exam', 'university', 'college',
      'course', 'tutorial', 'textbook', 'scholarship', 'academic',
      'knowledge', 'skills', 'training', 'certification', 'degree',
    ];

    const educationalMatches = adContent.keywords.filter(keyword =>
      educationalKeywords.some(edu => keyword.toLowerCase().includes(edu))
    ).length;

    score += Math.min(40, educationalMatches * 10);

    // Check for exam-specific relevance
    const examKeywords = ['jamb', 'waec', 'neco', 'utme', 'ssce'];
    const hasExamRelevance = adContent.keywords.some(keyword =>
      examKeywords.some(exam => keyword.toLowerCase().includes(exam))
    );

    if (hasExamRelevance) {
      score += 20;
    }

    return Math.max(0, Math.min(100, score));
  }

  private checkNigerianRelevance(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    context: AdContext
  ): number {
    let score = 0;

    // Check for approved Nigerian institutions
    const isNigerianInstitution = this.nigerianEducationalInstitutions.some(institution =>
      adContent.advertiserId.toLowerCase().includes(institution)
    );

    if (isNigerianInstitution) {
      score += 50;
    }

    // Check for approved educational brands
    const isApprovedBrand = this.approvedEducationalBrands.some(brand =>
      adContent.advertiserId.toLowerCase().includes(brand)
    );

    if (isApprovedBrand) {
      score += 30;
    }

    // Check for Nigerian context keywords
    const nigerianKeywords = [
      'nigeria', 'nigerian', 'naira', 'lagos', 'abuja', 'kano',
      'ibadan', 'port_harcourt', 'enugu', 'kaduna', 'jos',
      'federal_university', 'state_university', 'polytechnic',
    ];

    const nigerianMatches = adContent.keywords.filter(keyword =>
      nigerianKeywords.some(ng => keyword.toLowerCase().includes(ng))
    ).length;

    score += Math.min(20, nigerianMatches * 5);

    return Math.max(0, Math.min(100, score));
  }

  private checkExamSpecificCompliance(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    context: AdContext
  ): number {
    let score = 50; // Base score

    const examSpecificKeywords = {
      JAMB: [
        'university', 'admission', 'utme', 'jamb', 'post_utme',
        'degree', 'undergraduate', 'higher_education', 'campus',
      ],
      WAEC: [
        'secondary', 'ssce', 'waec', 'o_level', 'senior_secondary',
        'school_certificate', 'examination', 'further_education',
      ],
      NECO: [
        'neco', 'ssce', 'internal', 'external', 'secondary_education',
        'school_leaving', 'certificate', 'senior_school',
      ],
    };

    const relevantKeywords = examSpecificKeywords[context.examType] || [];
    const matches = adContent.keywords.filter(keyword =>
      relevantKeywords.some(relevant => keyword.toLowerCase().includes(relevant))
    ).length;

    score += Math.min(50, matches * 10);

    // Subject-specific bonus
    if (context.subject) {
      const hasSubjectRelevance = adContent.keywords.some(keyword =>
        keyword.toLowerCase().includes(context.subject!.toLowerCase())
      );

      if (hasSubjectRelevance) {
        score += 20;
      }
    }

    return Math.max(0, Math.min(100, score));
  }

  private checkPlacementAppropriateness(
    adContent: {
      advertiserId: string;
      category: AdCategory;
      contentType: string;
      keywords: string[];
      targetAudience: string[];
    },
    placement: AdPlacement,
    context: AdContext
  ): number {
    let score = 70; // Base score

    const placementPreferences = {
      quiz_start: ['motivation', 'preparation', 'study_tips'],
      quiz_end: ['results', 'performance', 'improvement'],
      between_questions: ['quick_tips', 'encouragement', 'focus'],
      post_results: ['analysis', 'next_steps', 'improvement', 'universities'],
      dashboard: ['overview', 'progress', 'goals'],
      subject_selection: ['subjects', 'curriculum', 'specialization'],
      analytics_view: ['performance', 'statistics', 'trends'],
      profile_view: ['personal', 'goals', 'achievements'],
      study_break: ['relaxation', 'motivation', 'rewards'],
      exam_completion: ['achievement', 'next_level', 'celebration', 'universities'],
    };

    const preferredKeywords = placementPreferences[placement] || [];
    const matches = adContent.keywords.filter(keyword =>
      preferredKeywords.some(preferred => keyword.toLowerCase().includes(preferred))
    ).length;

    score += Math.min(30, matches * 10);

    // Avoid disruptive content in sensitive placements
    const sensitiveContent = ['urgent', 'limited_time', 'act_now', 'warning'];
    const sensitivePlacements: AdPlacement[] = ['between_questions', 'quiz_start'];

    if (sensitivePlacements.includes(placement)) {
      const hasDisruptiveContent = adContent.keywords.some(keyword =>
        sensitiveContent.some(sensitive => keyword.toLowerCase().includes(sensitive))
      );

      if (hasDisruptiveContent) {
        score -= 30;
      }
    }

    return Math.max(0, Math.min(100, score));
  }

  async filterAllowedAdvertisers(context: AdContext): Promise<string[]> {
    const allowedAdvertisers: string[] = [];

    // Always include approved educational brands
    allowedAdvertisers.push(...this.approvedEducationalBrands);

    // Add Nigerian educational institutions
    allowedAdvertisers.push(...this.nigerianEducationalInstitutions);

    // Add exam-specific advertisers
    if (context.examType === 'JAMB') {
      allowedAdvertisers.push(
        'university-admissions',
        'scholarship-programs',
        'student-accommodation',
        'university-preparatory',
        'laptop-for-students',
        'internet-data-students',
      );
    }

    if (context.examType === 'WAEC' || context.examType === 'NECO') {
      allowedAdvertisers.push(
        'textbook-publishers',
        'stationery-supplies',
        'calculator-scientific',
        'tutorial-centers',
        'exam-preparation',
        'career-guidance',
      );
    }

    // Filter out any blocked advertisers
    return allowedAdvertisers.filter(advertiser =>
      !this.complianceRules.blockedAdvertisers.some(blocked =>
        advertiser.toLowerCase().includes(blocked)
      )
    );
  }

  async reportNonCompliantAd(
    adId: string,
    reason: string,
    context: AdContext
  ): Promise<void> {
    try {
      const report = {
        adId,
        reason,
        context: {
          examType: context.examType,
          subject: context.subject,
          userLevel: context.userProfile.studyLevel,
        },
        timestamp: new Date().toISOString(),
        userId: 'current_user', // Should be set from auth
      };

      const existingReports = await AsyncStorage.getItem('ad_compliance_reports');
      const reports = existingReports ? JSON.parse(existingReports) : [];
      reports.push(report);

      // Keep only last 100 reports
      const recentReports = reports.slice(-100);
      await AsyncStorage.setItem('ad_compliance_reports', JSON.stringify(recentReports));

      console.log(`Non-compliant ad reported: ${adId} - ${reason}`);
    } catch (error) {
      console.error('Failed to report non-compliant ad:', error);
    }
  }

  async getComplianceStatistics(): Promise<{
    totalAdsFiltered: number;
    complianceRate: number;
    topNonComplianceReasons: Array<{ reason: string; count: number }>;
    examSpecificCompliance: { [K in ExamType]?: number };
  }> {
    try {
      const reportsData = await AsyncStorage.getItem('ad_compliance_reports');
      if (!reportsData) {
        return {
          totalAdsFiltered: 0,
          complianceRate: 100,
          topNonComplianceReasons: [],
          examSpecificCompliance: {},
        };
      }

      const reports = JSON.parse(reportsData);
      const totalAdsFiltered = reports.length;

      // Assuming we track total ads shown somewhere
      const totalAdsShown = 1000; // Placeholder
      const complianceRate = ((totalAdsShown - totalAdsFiltered) / totalAdsShown) * 100;

      // Count reasons
      const reasonCounts: { [reason: string]: number } = {};
      reports.forEach((report: any) => {
        reasonCounts[report.reason] = (reasonCounts[report.reason] || 0) + 1;
      });

      const topNonComplianceReasons = Object.entries(reasonCounts)
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Calculate exam-specific compliance
      const examCounts: { [K in ExamType]?: number } = {};
      reports.forEach((report: any) => {
        const examType = report.context.examType;
        examCounts[examType] = (examCounts[examType] || 0) + 1;
      });

      const examSpecificCompliance: { [K in ExamType]?: number } = {};
      Object.keys(examCounts).forEach(examType => {
        const typeReports = examCounts[examType as ExamType] || 0;
        examSpecificCompliance[examType as ExamType] = Math.max(0, 100 - (typeReports / 10));
      });

      return {
        totalAdsFiltered,
        complianceRate,
        topNonComplianceReasons,
        examSpecificCompliance,
      };
    } catch (error) {
      console.error('Failed to get compliance statistics:', error);
      return {
        totalAdsFiltered: 0,
        complianceRate: 100,
        topNonComplianceReasons: [],
        examSpecificCompliance: {},
      };
    }
  }

  getComplianceRules(): AdComplianceFilter {
    return { ...this.complianceRules };
  }

  async updateComplianceRules(updates: Partial<AdComplianceFilter>): Promise<void> {
    this.complianceRules = { ...this.complianceRules, ...updates };

    try {
      await AsyncStorage.setItem('ad_compliance_rules', JSON.stringify(this.complianceRules));
      console.log('Compliance rules updated');
    } catch (error) {
      console.error('Failed to update compliance rules:', error);
    }
  }
}

export const educationalComplianceService = new EducationalComplianceService();