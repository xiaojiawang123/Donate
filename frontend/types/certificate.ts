export interface Certificate {
  _id: string
  title: string
  description: string
  icon: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  conditions: CertificateCondition[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CertificateCondition {
  type: 'projects_created' | 'donations_made' | 'donation_amount' | 'projects_supported' | 'community_engagement' | 'first_donation' | 'monthly_donor' | 'milestone_donor'
  target: number
  current: number
  description: string
}

export interface UserCertificate {
  _id: string
  userId: string
  certificateId: string
  certificate: Certificate
  isClaimed: boolean
  claimedAt?: string
  progress: CertificateCondition[]
  createdAt: string
}

export interface CertificateProgress {
  certificateId: string
  title: string
  description: string
  icon: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  conditions: CertificateCondition[]
  isEarned: boolean
  progress: CertificateCondition[]
  canClaim: boolean
}
