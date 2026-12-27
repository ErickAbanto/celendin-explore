import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { adminEntityListStyles as styles } from './AdminEntityList.styles';
import { Ionicons } from '@expo/vector-icons';
import { PERFIL_SECTIONS } from '../../constants/adminDefaults';
import { getPlaceImageSource } from '../../utils/images';
import AdminSponsorToggleCard from './AdminSponsorToggleCard';
import type {
  AdminEntityUnion,
  AdminTab,
  DirectoryItemDTO,
  EmergencyNumberDTO,
  PerfilSubTab,
  PlaceDTO,
  ThemeColors,
  TransportAgencyDTO,
} from '../../types/models';

export interface AdminEntityListProps {
  activeTab: AdminTab;
  perfilSubTab: PerfilSubTab;
  searchQuery: string;
  filteredList: AdminEntityUnion[];
  confirmDeleteId: string | null;
  listError: string;
  showAddButton: boolean;
  colors: ThemeColors;
  onSelectPerfilSubTab: (subTab: PerfilSubTab) => void;
  onChangeSearch: (q: string) => void;
  onOpenCreate: () => void;
  onOpenView: (item: AdminEntityUnion) => void;
  onOpenEdit: (item: AdminEntityUnion) => void;
  onRequestDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (id: string) => void;
}

export default function AdminEntityList({
  activeTab,
  perfilSubTab,
  searchQuery,
  filteredList,
  confirmDeleteId,
  listError,
  showAddButton,
  colors,
  onSelectPerfilSubTab,
  onChangeSearch,
  onOpenCreate,
  onOpenView,
  onOpenEdit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: AdminEntityListProps) {
  return (
    <View style={styles.body}>
      {activeTab === 'perfil' && (
        <View
          style={[
            styles.perfilSubBar,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          {PERFIL_SECTIONS.map((sec) => {
            const active = perfilSubTab === sec.key;
            return (
              <Pressable
                key={sec.key}
                style={[
                  styles.perfilSubChip,
                  active
                    ? styles.perfilSubChipActive
                    : {
                        backgroundColor: colors.cardAlt,
                        borderColor: colors.border,
                      },
                ]}
                onPress={() => onSelectPerfilSubTab(sec.key)}
              >
                <Text
                  style={[
                    styles.perfilSubChipText,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {sec.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Buscar registro..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={onChangeSearch}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => onChangeSearch('')}>
              <Ionicons
                name="close-circle"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          )}
        </View>

        {showAddButton && (
          <Pressable style={styles.createBtn} onPress={onOpenCreate}>
            <Ionicons name="add-circle" size={17} color="#FFFFFF" />
            <Text style={styles.createBtnText}>Agregar</Text>
          </Pressable>
        )}
      </View>

      {activeTab === 'directory' && <AdminSponsorToggleCard colors={colors} />}

      {!!listError && <Text style={styles.listErrorText}>{listError}</Text>}

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredList.map((item) => {
          const isConfirmingDelete = confirmDeleteId === item.id;
          const hasImage =
            activeTab === 'places' ||
            activeTab === 'directory' ||
            (activeTab === 'perfil' && perfilSubTab === 'favoritos');

          const displayTitle =
            ('nombre' in item && item.nombre) ||
            ('titulo' in item && item.titulo) ||
            ('empresa' in item && item.empresa) ||
            '';
          const displayBadge =
            ('categoria' in item && item.categoria) ||
            ('etiqueta' in item && item.etiqueta) ||
            (perfilSubTab === 'emergencias' ? 'Emergencia' : 'Transporte');

          let displaySub = '';
          if (
            activeTab === 'places' ||
            (activeTab === 'perfil' && perfilSubTab === 'favoritos')
          ) {
            const p = item as PlaceDTO;
            displaySub = `${p.direccionCorta || p.ubicacion} • ${
              p.distanciaCorta || 'Centro'
            } • ${p.precioTexto || 'Libre'}`;
          } else if (activeTab === 'directory') {
            const d = item as DirectoryItemDTO;
            displaySub = `${d.direccion} • ${d.telefono}`;
          } else if (perfilSubTab === 'emergencias') {
            const e = item as EmergencyNumberDTO;
            displaySub = `${e.numero} • ${e.detalle}`;
          } else {
            const b = item as TransportAgencyDTO;
            displaySub = `${b.ruta} • ${b.terminal}`;
          }

          const imgSource =
            hasImage && 'imagen' in item
              ? getPlaceImageSource(item.imagen)
              : null;

          return (
            <View
              key={item.id}
              style={[
                styles.itemCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.itemTopRow}>
                {imgSource ? (
                  <Image
                    source={imgSource}
                    style={styles.itemThumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.iconThumb,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name={
                        hasImage
                          ? 'image-outline'
                          : perfilSubTab === 'emergencias'
                          ? 'call-outline'
                          : 'bus-outline'
                      }
                      size={22}
                      color={colors.primaryLight}
                    />
                  </View>
                )}

                <View style={styles.itemInfo}>
                  <View style={styles.itemBadgeRow}>
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>{displayBadge}</Text>
                    </View>
                  </View>

                  <Text
                    style={[styles.itemName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {displayTitle}
                  </Text>

                  <Text
                    style={[styles.itemSub, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {displaySub}
                  </Text>
                </View>
              </View>

              {isConfirmingDelete ? (
                <View style={styles.confirmDeleteBar}>
                  <Text style={styles.confirmDeleteText}>
                    ¿Eliminar este registro?
                  </Text>
                  <View style={styles.confirmBtnsRow}>
                    <Pressable
                      style={styles.confirmCancelBtn}
                      onPress={onCancelDelete}
                    >
                      <Text style={styles.confirmCancelText}>Cancelar</Text>
                    </Pressable>
                    <Pressable
                      style={styles.confirmYesBtn}
                      onPress={() => onConfirmDelete(item.id)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color="#FFFFFF"
                      />
                      <Text style={styles.confirmYesText}>Sí, eliminar</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.actionsBar,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <Pressable
                    style={[
                      styles.actionBtn,
                      { backgroundColor: colors.cardAlt },
                    ]}
                    onPress={() => onOpenView(item)}
                  >
                    <Ionicons
                      name="eye-outline"
                      size={15}
                      color={colors.primaryLight}
                    />
                    <Text style={[styles.actionBtnText, { color: colors.text }]}>
                      Ver
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.actionBtn,
                      { backgroundColor: colors.cardAlt },
                    ]}
                    onPress={() => onOpenEdit(item)}
                  >
                    <Ionicons name="create-outline" size={15} color="#D97706" />
                    <Text style={[styles.actionBtnText, { color: colors.text }]}>
                      Editar
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionBtn, styles.deleteActionBtn]}
                    onPress={() => onRequestDelete(item.id)}
                  >
                    <Ionicons name="trash-outline" size={15} color="#E11D48" />
                    <Text style={styles.deleteActionText}>Eliminar</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
