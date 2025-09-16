import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  StudyGroup,
  PeerChallenge,
  SuccessStory,
  MotivationalContent,
  ExamStressSupport,
  LocalLanguage,
  NigerianState,
} from '../../types/nigerian-education';
import { ExamType, SubjectType } from '../../types/exam';

export class CulturalFeaturesService {
  private studyGroups: Map<string, StudyGroup> = new Map();
  private peerChallenges: Map<string, PeerChallenge> = new Map();
  private successStories: SuccessStory[] = [];
  private motivationalContent: MotivationalContent[] = [];
  private stressSupport: ExamStressSupport[] = [];

  async initialize(): Promise<void> {
    await this.loadStudyGroups();
    await this.loadPeerChallenges();
    await this.loadSuccessStories();
    await this.loadMotivationalContent();
    await this.loadStressSupport();
  }

  // Study Group Features
  async createStudyGroup(groupData: {
    name: string;
    description: string;
    examType: ExamType;
    subjects: SubjectType[];
    createdBy: string;
    isPublic: boolean;
    maxMembers: number;
  }): Promise<StudyGroup> {
    const studyGroup: StudyGroup = {
      id: Date.now().toString(),
      ...groupData,
      members: [{
        userId: groupData.createdBy,
        role: 'leader',
        joinedAt: new Date(),
        status: 'active',
      }],
      activities: [],
      settings: {
        isPublic: groupData.isPublic,
        allowInvites: true,
        maxMembers: groupData.maxMembers,
        requireApproval: !groupData.isPublic,
      },
      stats: {
        totalMembers: 1,
        activeMembers: 1,
        completedActivities: 0,
        averagePerformance: 0,
      },
    };

    this.studyGroups.set(studyGroup.id, studyGroup);
    await this.saveStudyGroups();

    return studyGroup;
  }

  async joinStudyGroup(groupId: string, userId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const group = this.studyGroups.get(groupId);
    if (!group) {
      return { success: false, message: 'Study group not found' };
    }

    if (group.members.length >= group.settings.maxMembers) {
      return { success: false, message: 'Study group is full' };
    }

    const isAlreadyMember = group.members.some(member => member.userId === userId);
    if (isAlreadyMember) {
      return { success: false, message: 'Already a member of this group' };
    }

    group.members.push({
      userId,
      role: 'member',
      joinedAt: new Date(),
      status: 'active',
    });

    group.stats.totalMembers = group.members.length;
    group.stats.activeMembers = group.members.filter(m => m.status === 'active').length;

    this.studyGroups.set(groupId, group);
    await this.saveStudyGroups();

    return { success: true, message: 'Successfully joined the study group!' };
  }

  async getStudyGroupsByExam(examType: ExamType): Promise<StudyGroup[]> {
    const groups = Array.from(this.studyGroups.values());
    return groups.filter(group => group.examType === examType && group.settings.isPublic);
  }

  async getUserStudyGroups(userId: string): Promise<StudyGroup[]> {
    const groups = Array.from(this.studyGroups.values());
    return groups.filter(group =>
      group.members.some(member => member.userId === userId)
    );
  }

  async addStudyGroupActivity(
    groupId: string,
    activity: {
      type: 'quiz' | 'discussion' | 'challenge' | 'study_session';
      title: string;
      description: string;
      scheduledDate?: Date;
    }
  ): Promise<void> {
    const group = this.studyGroups.get(groupId);
    if (!group) throw new Error('Study group not found');

    group.activities.push({
      id: Date.now().toString(),
      ...activity,
      participants: [],
      results: null,
    });

    this.studyGroups.set(groupId, group);
    await this.saveStudyGroups();
  }

  // Peer Challenge Features
  async createPeerChallenge(challengeData: {
    title: string;
    description: string;
    examType: ExamType;
    subject: SubjectType;
    challengeType: 'speed' | 'accuracy' | 'endurance' | 'knowledge';
    createdBy: string;
    timeLimit?: number;
    questionCount: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    duration: number; // days
  }): Promise<PeerChallenge> {
    const challenge: PeerChallenge = {
      id: Date.now().toString(),
      ...challengeData,
      participants: [],
      rules: {
        timeLimit: challengeData.timeLimit,
        questionCount: challengeData.questionCount,
        difficulty: challengeData.difficulty,
        passingScore: Math.floor(challengeData.questionCount * 0.6), // 60% to pass
      },
      prizes: {
        winner: ['Certificate of Excellence', 'Study Points Bonus'],
        participation: ['Participation Certificate', 'Study Points'],
      },
      startDate: new Date(),
      endDate: new Date(Date.now() + challengeData.duration * 24 * 60 * 60 * 1000),
      status: 'active',
    };

    this.peerChallenges.set(challenge.id, challenge);
    await this.savePeerChallenges();

    return challenge;
  }

  async joinPeerChallenge(challengeId: string, userId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const challenge = this.peerChallenges.get(challengeId);
    if (!challenge) {
      return { success: false, message: 'Challenge not found' };
    }

    if (challenge.status !== 'active') {
      return { success: false, message: 'Challenge is not active' };
    }

    const isAlreadyParticipant = challenge.participants.some(p => p.userId === userId);
    if (isAlreadyParticipant) {
      return { success: false, message: 'Already participating in this challenge' };
    }

    challenge.participants.push({
      userId,
      score: 0,
      timeSpent: 0,
    });

    this.peerChallenges.set(challengeId, challenge);
    await this.savePeerChallenges();

    return { success: true, message: 'Successfully joined the challenge!' };
  }

  async getActiveChallenges(examType?: ExamType): Promise<PeerChallenge[]> {
    const challenges = Array.from(this.peerChallenges.values());
    let activeChallenges = challenges.filter(c => c.status === 'active');

    if (examType) {
      activeChallenges = activeChallenges.filter(c => c.examType === examType);
    }

    return activeChallenges;
  }

  async submitChallengeResult(
    challengeId: string,
    userId: string,
    result: { score: number; timeSpent: number }
  ): Promise<void> {
    const challenge = this.peerChallenges.get(challengeId);
    if (!challenge) throw new Error('Challenge not found');

    const participant = challenge.participants.find(p => p.userId === userId);
    if (!participant) throw new Error('User not participating in this challenge');

    participant.score = result.score;
    participant.timeSpent = result.timeSpent;
    participant.completedAt = new Date();

    // Calculate rank
    const completedParticipants = challenge.participants
      .filter(p => p.completedAt)
      .sort((a, b) => {
        if (a.score !== b.score) return b.score - a.score; // Higher score first
        return a.timeSpent - b.timeSpent; // Faster time for same score
      });

    completedParticipants.forEach((p, index) => {
      p.rank = index + 1;
    });

    this.peerChallenges.set(challengeId, challenge);
    await this.savePeerChallenges();
  }

  // Success Story Features
  async submitSuccessStory(storyData: {
    studentName: string;
    school?: string;
    state: NigerianState;
    examType: ExamType;
    year: number;
    score: number;
    maxScore: number;
    university?: string;
    course?: string;
    story: string;
    tips: string[];
    studyPlan: {
      duration: number;
      dailyHours: number;
      focusSubjects: SubjectType[];
      strategies: string[];
    };
  }): Promise<SuccessStory> {
    const successStory: SuccessStory = {
      id: Date.now().toString(),
      ...storyData,
      achievement: {
        score: storyData.score,
        maxScore: storyData.maxScore,
        university: storyData.university,
        course: storyData.course,
      },
      verified: false, // Will be verified by moderators
      likes: 0,
      comments: [],
    };

    this.successStories.push(successStory);
    await this.saveSuccessStories();

    return successStory;
  }

  async getSuccessStories(filters: {
    examType?: ExamType;
    state?: NigerianState;
    year?: number;
    verified?: boolean;
  } = {}): Promise<SuccessStory[]> {
    let stories = [...this.successStories];

    if (filters.examType) {
      stories = stories.filter(s => s.examType === filters.examType);
    }

    if (filters.state) {
      stories = stories.filter(s => s.state === filters.state);
    }

    if (filters.year) {
      stories = stories.filter(s => s.year === filters.year);
    }

    if (filters.verified !== undefined) {
      stories = stories.filter(s => s.verified === filters.verified);
    }

    return stories.sort((a, b) => b.likes - a.likes); // Sort by likes
  }

  async likeSuccessStory(storyId: string): Promise<void> {
    const story = this.successStories.find(s => s.id === storyId);
    if (story) {
      story.likes += 1;
      await this.saveSuccessStories();
    }
  }

  async addCommentToStory(
    storyId: string,
    comment: { userId: string; message: string }
  ): Promise<void> {
    const story = this.successStories.find(s => s.id === storyId);
    if (story) {
      story.comments.push({
        ...comment,
        timestamp: new Date(),
      });
      await this.saveSuccessStories();
    }
  }

  // Motivational Content Features
  async getMotivationalContent(filters: {
    examType?: ExamType;
    targetAudience?: 'all' | 'struggling' | 'high_performers' | 'exam_season';
    language?: LocalLanguage;
  } = {}): Promise<MotivationalContent[]> {
    let content = [...this.motivationalContent];

    if (filters.examType) {
      content = content.filter(c => !c.examType || c.examType === filters.examType);
    }

    if (filters.targetAudience) {
      content = content.filter(c => c.targetAudience === 'all' || c.targetAudience === filters.targetAudience);
    }

    if (filters.language) {
      content = content.filter(c => c.language === filters.language);
    }

    return content.sort((a, b) => b.effectiveness.helpfulVotes - a.effectiveness.helpfulVotes);
  }

  async markContentAsHelpful(contentId: string): Promise<void> {
    const content = this.motivationalContent.find(c => c.id === contentId);
    if (content) {
      content.effectiveness.helpfulVotes += 1;
      await this.saveMotivationalContent();
    }
  }

  // Exam Stress Support Features
  async getStressSupport(filters: {
    type?: 'breathing_exercise' | 'meditation' | 'time_management' | 'confidence_building';
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
    language?: LocalLanguage;
  } = {}): Promise<ExamStressSupport[]> {
    let support = [...this.stressSupport];

    if (filters.type) {
      support = support.filter(s => s.type === filters.type);
    }

    if (filters.difficulty) {
      support = support.filter(s => s.difficulty === filters.difficulty);
    }

    if (filters.language) {
      support = support.filter(s => s.language === filters.language);
    }

    return support;
  }

  // Cultural Calendar Integration
  async getCulturallyAdaptedStudyPlan(
    examType: ExamType,
    userState: NigerianState
  ): Promise<{
    adaptations: Array<{
      period: string;
      adjustment: string;
      reason: string;
    }>;
    recommendations: string[];
  }> {
    const culturalEvents = await this.getCulturalEvents(userState);
    const adaptations: any[] = [];
    const recommendations: string[] = [];

    // Add Ramadan adaptations for northern states
    const northernStates = ['Kano', 'Kaduna', 'Sokoto', 'Katsina'];
    if (northernStates.includes(userState)) {
      adaptations.push({
        period: 'Ramadan Period',
        adjustment: 'Reduce study hours during day, increase after Iftar',
        reason: 'Respect for fasting obligations',
      });
      recommendations.push('Plan intensive study sessions after Iftar prayers');
      recommendations.push('Take advantage of early morning hours before Suhur');
    }

    // Add cultural festival adaptations
    adaptations.push({
      period: 'Major Festivals (Eid, Christmas)',
      adjustment: 'Light study only, focus on revision',
      reason: 'Family obligations and celebrations',
    });

    recommendations.push('Use festival periods for mental relaxation');
    recommendations.push('Connect with family members who are educational mentors');
    recommendations.push('Join community study groups during festivals');

    return { adaptations, recommendations };
  }

  private async getCulturalEvents(state: NigerianState): Promise<any[]> {
    // This would typically fetch from a cultural calendar API
    return [
      { name: 'Eid al-Fitr', impact: 'significant' },
      { name: 'Christmas', impact: 'significant' },
      { name: 'New Year', impact: 'moderate' },
    ];
  }

  // Data Persistence and Initialization
  private async loadStudyGroups(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('study_groups');
      if (stored) {
        const groupsArray: StudyGroup[] = JSON.parse(stored);
        this.studyGroups = new Map(groupsArray.map(group => [group.id, group]));
      } else {
        await this.initializeSampleStudyGroups();
      }
    } catch (error) {
      console.error('Failed to load study groups:', error);
      await this.initializeSampleStudyGroups();
    }
  }

  private async initializeSampleStudyGroups(): Promise<void> {
    const sampleGroups: StudyGroup[] = [
      {
        id: '1',
        name: 'JAMB Achievers 2025',
        description: 'High-performing students preparing for JAMB 2025',
        examType: 'JAMB',
        subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry'],
        createdBy: 'admin',
        members: [
          { userId: 'admin', role: 'leader', joinedAt: new Date(), status: 'active' },
          { userId: 'student1', role: 'member', joinedAt: new Date(), status: 'active' },
        ],
        activities: [],
        settings: {
          isPublic: true,
          allowInvites: true,
          maxMembers: 50,
          requireApproval: false,
        },
        stats: {
          totalMembers: 2,
          activeMembers: 2,
          completedActivities: 0,
          averagePerformance: 0,
        },
      },
    ];

    sampleGroups.forEach(group => {
      this.studyGroups.set(group.id, group);
    });

    await this.saveStudyGroups();
  }

  private async loadPeerChallenges(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('peer_challenges');
      if (stored) {
        const challengesArray: PeerChallenge[] = JSON.parse(stored);
        this.peerChallenges = new Map(challengesArray.map(challenge => [challenge.id, challenge]));
      }
    } catch (error) {
      console.error('Failed to load peer challenges:', error);
    }
  }

  private async loadSuccessStories(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('success_stories');
      if (stored) {
        this.successStories = JSON.parse(stored);
      } else {
        this.successStories = this.generateSampleSuccessStories();
        await this.saveSuccessStories();
      }
    } catch (error) {
      console.error('Failed to load success stories:', error);
      this.successStories = this.generateSampleSuccessStories();
    }
  }

  private generateSampleSuccessStories(): SuccessStory[] {
    return [
      {
        id: '1',
        studentName: 'Adaeze Okafor',
        school: 'Federal Government College Enugu',
        state: 'Enugu',
        examType: 'JAMB',
        year: 2024,
        achievement: {
          score: 356,
          maxScore: 400,
          rank: 15,
          university: 'University of Nigeria, Nsukka',
          course: 'Medicine and Surgery',
        },
        story: 'I started preparing for JAMB 18 months before the exam. The key was consistency and using TunedU daily for practice.',
        tips: [
          'Start early - at least 12 months before the exam',
          'Practice daily with TunedU',
          'Join study groups for motivation',
          'Focus on understanding, not memorization',
        ],
        studyPlan: {
          duration: 18,
          dailyHours: 6,
          focusSubjects: ['Physics', 'Chemistry', 'Biology', 'Mathematics'],
          strategies: ['Morning study sessions', 'Past questions practice', 'Group discussions'],
        },
        verified: true,
        likes: 234,
        comments: [],
      },
    ];
  }

  private async loadMotivationalContent(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('motivational_content');
      if (stored) {
        this.motivationalContent = JSON.parse(stored);
      } else {
        this.motivationalContent = this.generateSampleMotivationalContent();
        await this.saveMotivationalContent();
      }
    } catch (error) {
      console.error('Failed to load motivational content:', error);
      this.motivationalContent = this.generateSampleMotivationalContent();
    }
  }

  private generateSampleMotivationalContent(): MotivationalContent[] {
    return [
      {
        id: '1',
        type: 'quote',
        title: 'Daily Motivation',
        content: 'Success is not final, failure is not fatal: it is the courage to continue that counts.',
        targetAudience: 'all',
        language: 'en',
        author: 'Winston Churchill',
        tags: ['motivation', 'persistence', 'success'],
        effectiveness: { views: 1000, likes: 156, shares: 45, helpfulVotes: 234 },
      },
      {
        id: '2',
        type: 'tip',
        title: 'Exam Day Strategy',
        content: 'Read all questions first, then start with the easiest ones to build confidence.',
        targetAudience: 'exam_season',
        language: 'en',
        tags: ['exam', 'strategy', 'confidence'],
        effectiveness: { views: 800, likes: 120, shares: 30, helpfulVotes: 189 },
      },
    ];
  }

  private async loadStressSupport(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('stress_support');
      if (stored) {
        this.stressSupport = JSON.parse(stored);
      } else {
        this.stressSupport = this.generateSampleStressSupport();
        await this.saveStressSupport();
      }
    } catch (error) {
      console.error('Failed to load stress support:', error);
      this.stressSupport = this.generateSampleStressSupport();
    }
  }

  private generateSampleStressSupport(): ExamStressSupport[] {
    return [
      {
        id: '1',
        type: 'breathing_exercise',
        title: '4-7-8 Breathing Technique',
        description: 'A simple breathing exercise to reduce exam anxiety',
        duration: 5,
        instructions: [
          'Sit comfortably with your back straight',
          'Inhale through your nose for 4 counts',
          'Hold your breath for 7 counts',
          'Exhale through your mouth for 8 counts',
          'Repeat 4 times',
        ],
        difficulty: 'beginner',
        benefits: ['Reduces anxiety', 'Improves focus', 'Calms the mind'],
        whenToUse: ['Before exams', 'During study breaks', 'When feeling overwhelmed'],
        language: 'en',
      },
    ];
  }

  // Save methods
  private async saveStudyGroups(): Promise<void> {
    try {
      const groupsArray = Array.from(this.studyGroups.values());
      await AsyncStorage.setItem('study_groups', JSON.stringify(groupsArray));
    } catch (error) {
      console.error('Failed to save study groups:', error);
    }
  }

  private async savePeerChallenges(): Promise<void> {
    try {
      const challengesArray = Array.from(this.peerChallenges.values());
      await AsyncStorage.setItem('peer_challenges', JSON.stringify(challengesArray));
    } catch (error) {
      console.error('Failed to save peer challenges:', error);
    }
  }

  private async saveSuccessStories(): Promise<void> {
    try {
      await AsyncStorage.setItem('success_stories', JSON.stringify(this.successStories));
    } catch (error) {
      console.error('Failed to save success stories:', error);
    }
  }

  private async saveMotivationalContent(): Promise<void> {
    try {
      await AsyncStorage.setItem('motivational_content', JSON.stringify(this.motivationalContent));
    } catch (error) {
      console.error('Failed to save motivational content:', error);
    }
  }

  private async saveStressSupport(): Promise<void> {
    try {
      await AsyncStorage.setItem('stress_support', JSON.stringify(this.stressSupport));
    } catch (error) {
      console.error('Failed to save stress support:', error);
    }
  }
}

export const culturalFeaturesService = new CulturalFeaturesService();