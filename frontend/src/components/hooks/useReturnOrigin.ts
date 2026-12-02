import { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import type { RootTabParamList } from '../types/models';

export interface ReturnOriginRoute {
  params?: {
    returnTo?: keyof RootTabParamList;
  };
}

export interface ReturnOriginNavigation {
  setParams?: (params: Record<string, unknown>) => void;
  navigate?: (screen: keyof RootTabParamList) => void;
}

export function useReturnOrigin(
  route?: ReturnOriginRoute,
  navigation?: ReturnOriginNavigation,
  blocked = false
): {
  returnToTab: keyof RootTabParamList | undefined;
  handleReturnOrigin: () => boolean;
} {
  const returnToTab = route?.params?.returnTo;

  const handleReturnOrigin = useCallback(() => {
    const origin = route?.params?.returnTo;
    navigation?.setParams?.({ returnTo: undefined });
    if (origin) {
      navigation?.navigate?.(origin);
      return true;
    }
    return false;
  }, [route?.params?.returnTo, navigation]);

  useEffect(() => {
    if (!returnToTab || blocked) return undefined;
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      handleReturnOrigin
    );
    return () => sub.remove();
  }, [returnToTab, blocked, handleReturnOrigin]);

  return { returnToTab, handleReturnOrigin };
}
