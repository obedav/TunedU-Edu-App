import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Dimensions,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store';
import { setSelectedExam } from '../store/slices/examSlice';
import { ExamType } from '../types/exam';

const { width } = Dimensions.get('window');

interface ExamOption {
  type: ExamType;
  name: string;
  icon: string;
  color: string;
  description: string;
}

interface ExamSwitcherProps {
  onExamSwitch?: (examType: ExamType) => void;
}

const ExamSwitcher: React.FC<ExamSwitcherProps> = ({ onExamSwitch }) => {
  const dispatch = useDispatch();
  const { selectedExam } = useSelector((state: RootState) => state.exam);
  const [modalVisible, setModalVisible] = useState(false);

  const examOptions: ExamOption[] = [
    {
      type: 'JAMB',
      name: 'JAMB UTME',
      icon: '🏛️',
      color: '#2196F3',
      description: 'University entrance exam',
    },
    {
      type: 'WAEC',
      name: 'WAEC SSCE',
      icon: '📚',
      color: '#FF9800',
      description: 'Secondary school certificate',
    },
    {
      type: 'NECO',
      name: 'NECO SSCE',
      icon: '📝',
      color: '#9C27B0',
      description: 'National examination council',
    },
  ];

  const currentExam = examOptions.find(exam => exam.type === selectedExam);

  const handleExamSelect = (examType: ExamType) => {
    dispatch(setSelectedExam(examType));
    setModalVisible(false);
    onExamSwitch?.(examType);
  };

  const renderExamOption = ({ item }: { item: ExamOption }) => {
    const isSelected = selectedExam === item.type;

    return (
      <TouchableOpacity
        style={[
          styles.examOption,
          { borderColor: item.color },
          isSelected && { backgroundColor: `${item.color}15`, borderWidth: 2 },
        ]}
        onPress={() => handleExamSelect(item.type)}
        activeOpacity={0.8}
      >
        <View style={styles.examOptionContent}>
          <Text style={styles.examOptionIcon}>{item.icon}</Text>
          <View style={styles.examOptionInfo}>
            <Text style={[styles.examOptionName, { color: item.color }]}>
              {item.name}
            </Text>
            <Text style={styles.examOptionDescription}>
              {item.description}
            </Text>
          </View>
          {isSelected && (
            <View style={[styles.selectedIndicator, { backgroundColor: item.color }]}>
              <Text style={styles.selectedIcon}>✓</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (!currentExam) {
    return (
      <TouchableOpacity
        style={styles.switcherButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.switcherText}>Select Exam</Text>
        <Text style={styles.switcherArrow}>▼</Text>
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.switcherButton, { borderColor: currentExam.color }]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.8}
      >
        <Text style={styles.switcherIcon}>{currentExam.icon}</Text>
        <View style={styles.switcherInfo}>
          <Text style={[styles.switcherName, { color: currentExam.color }]}>
            {currentExam.name}
          </Text>
          <Text style={styles.switcherDescription}>
            Tap to switch exam
          </Text>
        </View>
        <Text style={styles.switcherArrow}>▼</Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Switch Exam</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Choose the exam you want to focus on
            </Text>

            <FlatList
              data={examOptions}
              renderItem={renderExamOption}
              keyExtractor={(item) => item.type}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.examList}
            />

            <View style={styles.modalInfo}>
              <Text style={styles.modalInfoText}>
                📊 Your progress across all exams will be maintained
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  switcherButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 12,
    marginVertical: 8,
  },
  switcherIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  switcherInfo: {
    flex: 1,
  },
  switcherName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  switcherDescription: {
    fontSize: 12,
    color: '#666666',
  },
  switcherText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
  },
  switcherArrow: {
    fontSize: 12,
    color: '#999999',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 34, // Account for safe area
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#999999',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666666',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  examList: {
    paddingHorizontal: 20,
  },
  examOption: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  examOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  examOptionIcon: {
    fontSize: 28,
    marginRight: 16,
  },
  examOptionInfo: {
    flex: 1,
  },
  examOptionName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  examOptionDescription: {
    fontSize: 13,
    color: '#666666',
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIcon: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalInfo: {
    backgroundColor: '#F5F5F5',
    margin: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalInfoText: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
});

export default ExamSwitcher;