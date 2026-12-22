import { StyleSheet } from 'react-native';

export const profileHeroCardStyles = StyleSheet.create({
  profileCard: {
    backgroundColor: '#0E4B37',
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: '#F5A623',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#111827', fontSize: 18, fontWeight: '900' },
  profileInfo: { flex: 1 },
  explorerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 166, 35, 0.22)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginBottom: 4,
  },
  explorerBadgeText: {
    color: '#FCD34D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  profileName: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  sosBtn: {
    backgroundColor: '#F43F5E',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sosText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
});
