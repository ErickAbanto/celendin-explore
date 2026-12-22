import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getGoogleMapsEmbedUrl } from '../../utils/maps';
import { getPlaceImageSource } from '../../utils/images';
import MapEmbedView from '../../ui/MapEmbedView';
import type {
  AdminEntityUnion,
  AdminTab,
  PerfilSubTab,
  PlaceDTO,
  ThemeColors,
} from '../../types/models';
import { adminEntityDetailStyles as styles } from './AdminEntityDetail.styles';

const HIDDEN_DETAIL_KEYS = [
  'id',
  '_id',
  'resenas',
  'tips',
  'imagen',
  'imagenUrl',
  'mapEmbedUrl',
];

export interface AdminEntityDetailProps {
  viewingItem: AdminEntityUnion | null;
  activeTab: AdminTab;
  perfilSubTab: PerfilSubTab;
  listError: string;
  colors: ThemeColors;
  onBack: () => void;
  onEdit: (item: AdminEntityUnion) => void;
}

export default function AdminEntityDetail({
  viewingItem,
  activeTab,
  perfilSubTab,
  listError,
  colors,
  onBack,
  onEdit,
}: AdminEntityDetailProps) {
  if (!viewingItem) return null;

  const imgSource =
    'imagen' in viewingItem ? getPlaceImageSource(viewingItem.imagen) : null;
  const showMap =
    activeTab === 'places' ||
    (activeTab === 'perfil' && perfilSubTab === 'favoritos');
  const title =
    ('nombre' in viewingItem && viewingItem.nombre) ||
    ('titulo' in viewingItem && viewingItem.titulo) ||
    ('empresa' in viewingItem && viewingItem.empresa) ||
    '';
  const placeTips = 'tips' in viewingItem ? viewingItem.tips : undefined;

  return (
    <View style={styles.body}>
      <View
        style={[
          styles.subHeader,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Pressable style={styles.backRowBtn} onPress={onBack}>
          <Ionicons name="arrow-back" size={18} color={colors.text} />
          <Text style={[styles.subHeaderTitle, { color: colors.text }]}>
            Detalle del Registro
          </Text>
        </Pressable>

        <Pressable
          style={styles.editFromViewBtn}
          onPress={() => onEdit(viewingItem)}
        >
          <Ionicons name="create-outline" size={15} color="#FFFFFF" />
          <Text style={styles.editFromViewText}>Editar</Text>
        </Pressable>
      </View>

      {!!listError && <Text style={styles.listErrorText}>{listError}</Text>}

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
      >
        <View
          style={[
            styles.viewCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {imgSource && (
            <Image
              source={imgSource}
              style={styles.viewHeroImage}
              resizeMode="cover"
            />
          )}

          <View style={styles.viewCardBody}>
            <Text style={[styles.viewTitle, { color: colors.text }]}>
              {title}
            </Text>

            {placeTips && (
              <View style={styles.viewFieldRow}>
                <Text
                  style={[styles.viewFieldLabel, { color: colors.textMuted }]}
                >
                  RECOMENDACIONES / QUÉ LLEVAR:
                </Text>
                <Text style={[styles.viewFieldValue, { color: colors.text }]}>
                  {[
                    placeTips.llevar && `Llevar: ${placeTips.llevar}`,
                    placeTips.mejorHorario &&
                      `Mejor horario: ${placeTips.mejorHorario}`,
                    placeTips.dificultad &&
                      `Dificultad: ${placeTips.dificultad}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            )}

            {Object.entries(viewingItem)
              .filter(
                ([k, v]) =>
                  !HIDDEN_DETAIL_KEYS.includes(k) && v !== '' && v != null
              )
              .map(([k, v]) => (
                <View key={k} style={styles.viewFieldRow}>
                  <Text
                    style={[styles.viewFieldLabel, { color: colors.textMuted }]}
                  >
                    {k.toUpperCase()}:
                  </Text>
                  <Text style={[styles.viewFieldValue, { color: colors.text }]}>
                    {String(v)}
                  </Text>
                </View>
              ))}

            {showMap && (
              <View style={styles.mapPreviewSection}>
                <Text
                  style={[styles.viewFieldLabel, { color: colors.textMuted }]}
                >
                  UBICACIÓN EN EL MAPA:
                </Text>
                <MapEmbedView
                  embedSrc={getGoogleMapsEmbedUrl(viewingItem as PlaceDTO)}
                  colors={colors}
                  height={190}
                />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
