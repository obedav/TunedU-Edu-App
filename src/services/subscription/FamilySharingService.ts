import {
  FamilyGroup,
  FamilyMember,
  UserSubscription,
  SubscriptionTier
} from '../../types/subscription';
import { ExamType } from '../../types/exam';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FamilyInvitation {
  id: string;
  familyGroupId: string;
  inviterUserId: string;
  inviterName: string;
  inviteeEmail: string;
  inviteePhone?: string;
  role: 'parent' | 'child';
  examAccess: ExamType[];
  sentAt: Date;
  expiresAt: Date;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  message?: string;
}

export interface FamilyMemberActivity {
  userId: string;
  userName: string;
  examType: ExamType;
  subject: string;
  questionsAnswered: number;
  timeSpent: number; // minutes
  score: number;
  date: Date;
}

export interface FamilyProgressReport {
  familyGroupId: string;
  reportPeriod: {
    start: Date;
    end: Date;
  };
  memberProgress: Array<{
    userId: string;
    userName: string;
    role: FamilyMember['role'];
    totalStudyTime: number;
    questionsAnswered: number;
    averageScore: number;
    examProgress: Record<ExamType, {
      studyTime: number;
      questionsAnswered: number;
      averageScore: number;
      improvement: number; // percentage change
    }>;
    streakDays: number;
    achievements: string[];
  }>;
  familyGoals: {
    totalStudyTimeGoal: number;
    achievedStudyTime: number;
    familyStreakGoal: number;
    currentFamilyStreak: number;
  };
  recommendations: string[];
}

export interface FamilySettings {
  studyTimeRestrictions: {
    enabled: boolean;
    allowedHours: {
      start: string; // HH:MM format
      end: string;
    };
    weekdaysOnly: boolean;
  };
  contentFilters: {
    maxDifficultyLevel: 'easy' | 'medium' | 'hard' | 'expert';
    blockedTopics: string[];
    parentalGuidanceRequired: boolean;
  };
  progressSharing: {
    shareWithAllMembers: boolean;
    parentsCanViewAll: boolean;
    childrenCanViewSiblings: boolean;
  };
  notifications: {
    studyReminders: boolean;
    achievementAlerts: boolean;
    progressReports: 'daily' | 'weekly' | 'monthly' | 'none';
  };
  examAccess: {
    restrictByAge: boolean;
    ageRestrictions: Record<ExamType, number>; // minimum age
  };
}

export class FamilySharingService {
  private static instance: FamilySharingService;
  private familyGroups: Map<string, FamilyGroup> = new Map();
  private familyInvitations: Map<string, FamilyInvitation> = new Map();
  private familyActivities: Map<string, FamilyMemberActivity[]> = new Map();

  private constructor() {
    this.loadFamilyData();
  }

  static getInstance(): FamilySharingService {
    if (!FamilySharingService.instance) {
      FamilySharingService.instance = new FamilySharingService();
    }
    return FamilySharingService.instance;
  }

  /**
   * Create a new family group for family sharing plans
   */
  async createFamilyGroup(
    ownerUserId: string,
    ownerName: string,
    subscriptionId: string,
    subscriptionTier: SubscriptionTier,
    groupName?: string
  ): Promise<FamilyGroup> {
    // Verify subscription supports family sharing
    if (!this.isFamilySharingEligible(subscriptionTier)) {
      throw new Error('Current subscription does not support family sharing');
    }

    const maxMembers = this.getMaxFamilyMembers(subscriptionTier);
    const allowedExams = this.getAllowedExams(subscriptionTier);

    const familyGroup: FamilyGroup = {
      id: this.generateFamilyGroupId(),
      ownerId: ownerUserId,
      name: groupName || `${ownerName}'s Family`,
      members: [{
        userId: ownerUserId,
        role: 'owner',
        joinedAt: new Date(),
        permissions: {
          canViewProgress: true,
          canChangeSettings: true,
          canInviteMembers: true
        },
        examAccess: allowedExams
      }],
      subscriptionId,
      maxMembers,
      createdAt: new Date(),
      settings: this.getDefaultFamilySettings(allowedExams)
    };

    this.familyGroups.set(familyGroup.id, familyGroup);
    await this.saveFamilyGroup(familyGroup);

    return familyGroup;
  }

  /**
   * Invite a new member to family group
   */
  async inviteFamilyMember(
    familyGroupId: string,
    inviterUserId: string,
    inviteeEmail: string,
    role: 'parent' | 'child',
    examAccess?: ExamType[],
    customMessage?: string
  ): Promise<FamilyInvitation> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    // Check if inviter has permission
    const inviterMember = familyGroup.members.find(m => m.userId === inviterUserId);
    if (!inviterMember || !inviterMember.permissions.canInviteMembers) {
      throw new Error('No permission to invite family members');
    }

    // Check if family group is full
    if (familyGroup.members.length >= familyGroup.maxMembers) {
      throw new Error('Family group has reached maximum member limit');
    }

    // Check if email is already invited or is a member
    const existingMember = familyGroup.members.find(m => m.userId === inviteeEmail);
    const existingInvitation = Array.from(this.familyInvitations.values()).find(
      inv => inv.familyGroupId === familyGroupId && inv.inviteeEmail === inviteeEmail && inv.status === 'pending'
    );

    if (existingMember) {
      throw new Error('User is already a family member');
    }

    if (existingInvitation) {
      throw new Error('Invitation already pending for this email');
    }

    // Create invitation
    const invitation: FamilyInvitation = {
      id: this.generateInvitationId(),
      familyGroupId,
      inviterUserId,
      inviterName: await this.getUserName(inviterUserId),
      inviteeEmail,
      role,
      examAccess: examAccess || familyGroup.settings.allowedExams,
      sentAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      status: 'pending',
      message: customMessage
    };

    this.familyInvitations.set(invitation.id, invitation);
    await this.saveFamilyInvitation(invitation);

    // Send invitation notification (email/SMS)
    await this.sendInvitationNotification(invitation);

    return invitation;
  }

  /**
   * Accept family invitation
   */
  async acceptFamilyInvitation(
    invitationId: string,
    acceptingUserId: string,
    acceptingUserName: string
  ): Promise<FamilyGroup> {
    const invitation = this.familyInvitations.get(invitationId);

    if (!invitation) {
      throw new Error('Invitation not found');
    }

    if (invitation.status !== 'pending') {
      throw new Error('Invitation is no longer valid');
    }

    if (invitation.expiresAt < new Date()) {
      invitation.status = 'expired';
      await this.saveFamilyInvitation(invitation);
      throw new Error('Invitation has expired');
    }

    const familyGroup = this.familyGroups.get(invitation.familyGroupId);
    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    // Check if family group is full
    if (familyGroup.members.length >= familyGroup.maxMembers) {
      throw new Error('Family group is full');
    }

    // Add user to family group
    const newMember: FamilyMember = {
      userId: acceptingUserId,
      role: invitation.role,
      joinedAt: new Date(),
      permissions: this.getDefaultPermissions(invitation.role),
      examAccess: invitation.examAccess
    };

    familyGroup.members.push(newMember);

    // Update invitation status
    invitation.status = 'accepted';

    // Save changes
    await this.saveFamilyGroup(familyGroup);
    await this.saveFamilyInvitation(invitation);

    // Notify family members
    await this.notifyFamilyMemberJoined(familyGroup, newMember, acceptingUserName);

    return familyGroup;
  }

  /**
   * Remove family member
   */
  async removeFamilyMember(
    familyGroupId: string,
    removerUserId: string,
    memberToRemoveId: string,
    reason?: string
  ): Promise<void> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    const removerMember = familyGroup.members.find(m => m.userId === removerUserId);
    const memberToRemove = familyGroup.members.find(m => m.userId === memberToRemoveId);

    if (!removerMember || !memberToRemove) {
      throw new Error('Member not found');
    }

    // Check permissions
    if (removerMember.role !== 'owner' && removerUserId !== memberToRemoveId) {
      throw new Error('Only family owner can remove other members');
    }

    // Cannot remove the owner
    if (memberToRemove.role === 'owner') {
      throw new Error('Cannot remove family owner');
    }

    // Remove member
    familyGroup.members = familyGroup.members.filter(m => m.userId !== memberToRemoveId);

    await this.saveFamilyGroup(familyGroup);

    // Notify about removal
    await this.notifyFamilyMemberRemoved(familyGroup, memberToRemove, reason);
  }

  /**
   * Get family group for user
   */
  async getFamilyGroupForUser(userId: string): Promise<FamilyGroup | null> {
    // Find family group where user is a member
    for (const familyGroup of this.familyGroups.values()) {
      const isMember = familyGroup.members.some(m => m.userId === userId);
      if (isMember) {
        return familyGroup;
      }
    }

    return null;
  }

  /**
   * Get family progress report
   */
  async getFamilyProgressReport(
    familyGroupId: string,
    requesterId: string,
    period: { start: Date; end: Date }
  ): Promise<FamilyProgressReport> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    const requesterMember = familyGroup.members.find(m => m.userId === requesterId);
    if (!requesterMember) {
      throw new Error('Not a family member');
    }

    // Check permissions
    if (!requesterMember.permissions.canViewProgress && requesterMember.role !== 'owner') {
      throw new Error('No permission to view family progress');
    }

    // Get activities for the period
    const familyActivities = this.familyActivities.get(familyGroupId) || [];
    const periodActivities = familyActivities.filter(
      activity => activity.date >= period.start && activity.date <= period.end
    );

    // Generate member progress
    const memberProgress = await Promise.all(
      familyGroup.members.map(async member => {
        const memberActivities = periodActivities.filter(a => a.userId === member.userId);

        const totalStudyTime = memberActivities.reduce((sum, a) => sum + a.timeSpent, 0);
        const questionsAnswered = memberActivities.reduce((sum, a) => sum + a.questionsAnswered, 0);
        const averageScore = memberActivities.length > 0
          ? memberActivities.reduce((sum, a) => sum + a.score, 0) / memberActivities.length
          : 0;

        // Calculate exam-specific progress
        const examProgress: Record<ExamType, any> = {} as Record<ExamType, any>;

        member.examAccess.forEach(examType => {
          const examActivities = memberActivities.filter(a => a.examType === examType);

          examProgress[examType] = {
            studyTime: examActivities.reduce((sum, a) => sum + a.timeSpent, 0),
            questionsAnswered: examActivities.reduce((sum, a) => sum + a.questionsAnswered, 0),
            averageScore: examActivities.length > 0
              ? examActivities.reduce((sum, a) => sum + a.score, 0) / examActivities.length
              : 0,
            improvement: await this.calculateImprovement(member.userId, examType, period)
          };
        });

        return {
          userId: member.userId,
          userName: await this.getUserName(member.userId),
          role: member.role,
          totalStudyTime,
          questionsAnswered,
          averageScore,
          examProgress,
          streakDays: await this.calculateStreakDays(member.userId, period.end),
          achievements: await this.getUserAchievements(member.userId, period)
        };
      })
    );

    // Calculate family goals
    const totalFamilyStudyTime = memberProgress.reduce((sum, mp) => sum + mp.totalStudyTime, 0);
    const familyGoals = {
      totalStudyTimeGoal: familyGroup.members.length * 60 * 7, // 1 hour per day per member
      achievedStudyTime: totalFamilyStudyTime,
      familyStreakGoal: 7, // 7 day family streak
      currentFamilyStreak: await this.calculateFamilyStreak(familyGroupId)
    };

    // Generate recommendations
    const recommendations = this.generateFamilyRecommendations(memberProgress, familyGoals);

    return {
      familyGroupId,
      reportPeriod: period,
      memberProgress,
      familyGoals,
      recommendations
    };
  }

  /**
   * Update family settings
   */
  async updateFamilySettings(
    familyGroupId: string,
    updaterUserId: string,
    newSettings: Partial<FamilySettings>
  ): Promise<FamilyGroup> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    const updaterMember = familyGroup.members.find(m => m.userId === updaterUserId);
    if (!updaterMember || !updaterMember.permissions.canChangeSettings) {
      throw new Error('No permission to change family settings');
    }

    // Update settings
    familyGroup.settings = { ...familyGroup.settings, ...newSettings };

    await this.saveFamilyGroup(familyGroup);

    return familyGroup;
  }

  /**
   * Check if user can access exam based on family settings
   */
  canUserAccessExam(
    familyGroup: FamilyGroup,
    userId: string,
    examType: ExamType,
    userAge?: number
  ): {
    canAccess: boolean;
    reason?: string;
  } {
    const member = familyGroup.members.find(m => m.userId === userId);

    if (!member) {
      return { canAccess: false, reason: 'Not a family member' };
    }

    // Check exam access permissions
    if (!member.examAccess.includes(examType)) {
      return { canAccess: false, reason: 'Exam not included in your access' };
    }

    // Check age restrictions
    if (familyGroup.settings.examAccess.restrictByAge && userAge) {
      const minAge = familyGroup.settings.examAccess.ageRestrictions[examType];
      if (minAge && userAge < minAge) {
        return { canAccess: false, reason: `Minimum age ${minAge} required for ${examType}` };
      }
    }

    // Check time restrictions
    if (familyGroup.settings.studyTimeRestrictions.enabled && member.role === 'child') {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentTime = currentHour * 60 + currentMinute;

      const [startHour, startMinute] = familyGroup.settings.studyTimeRestrictions.allowedHours.start.split(':').map(Number);
      const [endHour, endMinute] = familyGroup.settings.studyTimeRestrictions.allowedHours.end.split(':').map(Number);

      const startTime = startHour * 60 + startMinute;
      const endTime = endHour * 60 + endMinute;

      if (currentTime < startTime || currentTime > endTime) {
        return { canAccess: false, reason: 'Outside allowed study hours' };
      }

      // Check weekdays only restriction
      if (familyGroup.settings.studyTimeRestrictions.weekdaysOnly) {
        const dayOfWeek = now.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
          return { canAccess: false, reason: 'Study restricted to weekdays only' };
        }
      }
    }

    return { canAccess: true };
  }

  /**
   * Record family member activity
   */
  async recordFamilyMemberActivity(
    familyGroupId: string,
    activity: Omit<FamilyMemberActivity, 'userName'>
  ): Promise<void> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      return; // Silently fail if family group not found
    }

    const member = familyGroup.members.find(m => m.userId === activity.userId);
    if (!member) {
      return; // Silently fail if not a family member
    }

    const fullActivity: FamilyMemberActivity = {
      ...activity,
      userName: await this.getUserName(activity.userId)
    };

    if (!this.familyActivities.has(familyGroupId)) {
      this.familyActivities.set(familyGroupId, []);
    }

    this.familyActivities.get(familyGroupId)!.push(fullActivity);

    // Keep only last 1000 activities per family
    const activities = this.familyActivities.get(familyGroupId)!;
    if (activities.length > 1000) {
      activities.splice(0, activities.length - 1000);
    }

    await this.saveFamilyActivities(familyGroupId, activities);
  }

  // Private helper methods

  private isFamilySharingEligible(tier: SubscriptionTier): boolean {
    return ['student_annual', 'complete_secondary'].includes(tier);
  }

  private getMaxFamilyMembers(tier: SubscriptionTier): number {
    switch (tier) {
      case 'student_annual':
        return 5;
      case 'complete_secondary':
        return 8;
      default:
        return 1;
    }
  }

  private getAllowedExams(tier: SubscriptionTier): ExamType[] {
    return ['JAMB', 'WAEC', 'NECO']; // All family sharing plans include all exams
  }

  private getDefaultFamilySettings(allowedExams: ExamType[]): FamilySettings {
    return {
      studyTimeRestrictions: {
        enabled: false,
        allowedHours: {
          start: '06:00',
          end: '22:00'
        },
        weekdaysOnly: false
      },
      contentFilters: {
        maxDifficultyLevel: 'expert',
        blockedTopics: [],
        parentalGuidanceRequired: false
      },
      progressSharing: {
        shareWithAllMembers: true,
        parentsCanViewAll: true,
        childrenCanViewSiblings: true
      },
      notifications: {
        studyReminders: true,
        achievementAlerts: true,
        progressReports: 'weekly'
      },
      examAccess: {
        restrictByAge: false,
        ageRestrictions: {
          JAMB: 16,
          WAEC: 15,
          NECO: 15
        }
      }
    };
  }

  private getDefaultPermissions(role: FamilyMember['role']): FamilyMember['permissions'] {
    switch (role) {
      case 'owner':
        return {
          canViewProgress: true,
          canChangeSettings: true,
          canInviteMembers: true
        };
      case 'parent':
        return {
          canViewProgress: true,
          canChangeSettings: false,
          canInviteMembers: true
        };
      case 'child':
        return {
          canViewProgress: false,
          canChangeSettings: false,
          canInviteMembers: false
        };
    }
  }

  private generateFamilyGroupId(): string {
    return `family_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateInvitationId(): string {
    return `invitation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async getUserName(userId: string): Promise<string> {
    // In a real implementation, this would fetch from user service
    return `User ${userId.substring(0, 8)}`;
  }

  private async calculateImprovement(userId: string, examType: ExamType, period: { start: Date; end: Date }): Promise<number> {
    // Calculate improvement percentage over the period
    return Math.random() * 20 - 10; // Mock improvement between -10% and +10%
  }

  private async calculateStreakDays(userId: string, endDate: Date): Promise<number> {
    // Calculate consecutive study days
    return Math.floor(Math.random() * 14); // Mock streak 0-14 days
  }

  private async getUserAchievements(userId: string, period: { start: Date; end: Date }): Promise<string[]> {
    // Get achievements earned in period
    const mockAchievements = ['Study Streak', 'Perfect Score', 'Quick Learner', 'Subject Master'];
    return mockAchievements.slice(0, Math.floor(Math.random() * 3));
  }

  private async calculateFamilyStreak(familyGroupId: string): Promise<number> {
    // Calculate family streak (consecutive days where all members studied)
    return Math.floor(Math.random() * 10);
  }

  private generateFamilyRecommendations(memberProgress: any[], familyGoals: any): string[] {
    const recommendations: string[] = [];

    const lowPerformers = memberProgress.filter(mp => mp.averageScore < 60);
    if (lowPerformers.length > 0) {
      recommendations.push(`${lowPerformers.length} family member(s) need extra support`);
    }

    const totalStudyTime = memberProgress.reduce((sum, mp) => sum + mp.totalStudyTime, 0);
    if (totalStudyTime < familyGoals.totalStudyTimeGoal * 0.5) {
      recommendations.push('Family study time is below target - consider setting daily reminders');
    }

    if (familyGoals.currentFamilyStreak < familyGoals.familyStreakGoal) {
      recommendations.push('Work together to maintain daily study streak');
    }

    return recommendations;
  }

  private async sendInvitationNotification(invitation: FamilyInvitation): Promise<void> {
    // Send email/SMS invitation
    console.log(`Sending invitation to ${invitation.inviteeEmail} for family group ${invitation.familyGroupId}`);
  }

  private async notifyFamilyMemberJoined(familyGroup: FamilyGroup, newMember: FamilyMember, memberName: string): Promise<void> {
    // Notify existing family members
    console.log(`${memberName} joined family group ${familyGroup.name}`);
  }

  private async notifyFamilyMemberRemoved(familyGroup: FamilyGroup, removedMember: FamilyMember, reason?: string): Promise<void> {
    // Notify about member removal
    console.log(`Member removed from family group ${familyGroup.name}. Reason: ${reason || 'Not specified'}`);
  }

  // Storage methods
  private async loadFamilyData(): Promise<void> {
    try {
      // Load family groups
      const groupsJson = await AsyncStorage.getItem('family_groups');
      if (groupsJson) {
        const groups: FamilyGroup[] = JSON.parse(groupsJson);
        groups.forEach(group => {
          this.familyGroups.set(group.id, group);
        });
      }

      // Load invitations
      const invitationsJson = await AsyncStorage.getItem('family_invitations');
      if (invitationsJson) {
        const invitations: FamilyInvitation[] = JSON.parse(invitationsJson);
        invitations.forEach(invitation => {
          this.familyInvitations.set(invitation.id, invitation);
        });
      }

    } catch (error) {
      console.error('Failed to load family data:', error);
    }
  }

  private async saveFamilyGroup(familyGroup: FamilyGroup): Promise<void> {
    try {
      this.familyGroups.set(familyGroup.id, familyGroup);

      const allGroups = Array.from(this.familyGroups.values());
      await AsyncStorage.setItem('family_groups', JSON.stringify(allGroups));
    } catch (error) {
      console.error('Failed to save family group:', error);
    }
  }

  private async saveFamilyInvitation(invitation: FamilyInvitation): Promise<void> {
    try {
      this.familyInvitations.set(invitation.id, invitation);

      const allInvitations = Array.from(this.familyInvitations.values());
      await AsyncStorage.setItem('family_invitations', JSON.stringify(allInvitations));
    } catch (error) {
      console.error('Failed to save family invitation:', error);
    }
  }

  private async saveFamilyActivities(familyGroupId: string, activities: FamilyMemberActivity[]): Promise<void> {
    try {
      await AsyncStorage.setItem(`family_activities_${familyGroupId}`, JSON.stringify(activities));
    } catch (error) {
      console.error('Failed to save family activities:', error);
    }
  }

  /**
   * Get pending invitations for user
   */
  async getPendingInvitations(userEmail: string): Promise<FamilyInvitation[]> {
    return Array.from(this.familyInvitations.values()).filter(
      invitation => invitation.inviteeEmail === userEmail && invitation.status === 'pending'
    );
  }

  /**
   * Reject family invitation
   */
  async rejectFamilyInvitation(invitationId: string, reason?: string): Promise<void> {
    const invitation = this.familyInvitations.get(invitationId);

    if (!invitation) {
      throw new Error('Invitation not found');
    }

    invitation.status = 'rejected';
    invitation.message = reason;

    await this.saveFamilyInvitation(invitation);
  }

  /**
   * Leave family group
   */
  async leaveFamilyGroup(familyGroupId: string, userId: string): Promise<void> {
    const familyGroup = this.familyGroups.get(familyGroupId);

    if (!familyGroup) {
      throw new Error('Family group not found');
    }

    const member = familyGroup.members.find(m => m.userId === userId);
    if (!member) {
      throw new Error('Not a family member');
    }

    if (member.role === 'owner') {
      throw new Error('Owner cannot leave family group. Transfer ownership first.');
    }

    // Remove member
    familyGroup.members = familyGroup.members.filter(m => m.userId !== userId);

    await this.saveFamilyGroup(familyGroup);
  }
}