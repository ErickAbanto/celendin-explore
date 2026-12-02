import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PERFIL_SECTIONS } from '../../constants/adminDefaults';
import { getPlaceImageSource } from '../../utils/images';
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

const styles = StyleSheet.create({
  body: { flex: 1 },
  perfilSubBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  perfilSubChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 6,
    alignItems: 'center',
  },
  perfilSubChipActive: { backgroundColor: '#0F5C41', borderColor: '#0F5C41' },
  perfilSubChipText: { fontSize: 12, fontWeight: '700' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  createBtn: {
    height: 38,
    backgroundColor: '#0F5C41',
    borderRadius: 10,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  listErrorText: {
    color: '#E11D48',
    fontSize: 12.5,
    fontWeight: '700',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  listScroll: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 28, gap: 12 },
  itemCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  itemTopRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
    alignItems: 'center',
  },
  itemThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
  },
  iconThumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: { flex: 1 },
  itemBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  catBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  catBadgeText: { color: '#B45309', fontSize: 10.5, fontWeight: '800' },
  itemName: { fontSize: 15, fontWeight: '800' },
  itemSub: { fontSize: 12, marginTop: 2 },
  actionsBar: { flexDirection: 'row', borderTopWidth: 1, padding: 8, gap: 8 },
  actionBtn: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700' },
  deleteActionBtn: { backgroundColor: '#FFF1F2' },
  deleteActionText: { color: '#E11D48', fontSize: 12, fontWeight: '800' },
  confirmDeleteBar: {
    backgroundColor: '#FFF1F2',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmDeleteText: { color: '#9F1239', fontSize: 12.5, fontWeight: '800' },
  confirmBtnsRow: { flexDirection: 'row', gap: 8 },
  confirmCancelBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  confirmCancelText: { color: '#4B5563', fontSize: 12, fontWeight: '700' },
  confirmYesBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  confirmYesText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
