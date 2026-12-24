import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOrder } from '@/context/OrderContext';
import { departmentData, hasGradeAndClass } from '@/lib/departmentData';
import { checkName, checkPhone, normalizeName, normalizePhone } from '@/lib/userInput';

/**
 * 注文者情報の入力フォーム。
 *
 * 入力内容は端末（OrderContext / localStorage）に保存し、
 * 次回以降は初期値として出す。
 */
export function useRegisterForm() {
  const router = useRouter();
  const { userInfo, setUserInfo } = useOrder();

  const [name, setName] = useState(userInfo?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(userInfo?.phoneNumber || '');
  const [department, setDepartment] = useState(userInfo?.department || '');
  const [grade, setGrade] = useState(userInfo?.grade || '');
  const [className, setClassName] = useState(userInfo?.className || '');

  // 保存してあるユーザー情報が読めたら（または変わったら）、入力欄に入れ直す。
  // 描画の途中で前回と比べて直す（effect で setState すると、描画がもう1回余分に走る）
  const [prevUserInfo, setPrevUserInfo] = useState(userInfo);
  if (userInfo !== prevUserInfo) {
    setPrevUserInfo(userInfo);
    if (userInfo) {
      if (userInfo.name) setName(userInfo.name);
      if (userInfo.phoneNumber) setPhoneNumber(userInfo.phoneNumber);
      if (userInfo.department) setDepartment(userInfo.department);
      if (userInfo.grade) setGrade(userInfo.grade);
      if (userInfo.className) setClassName(userInfo.className);
    }
  }

  const availableGrades = useMemo(
    () => (department ? departmentData[department]?.grades || [] : []),
    [department]
  );

  const availableClasses = useMemo(
    () => (department && grade ? departmentData[department]?.classes[grade] || [] : []),
    [department, grade]
  );

  // 学科を変えたら学年・クラスはやり直し。
  // ただし学年が1つしかない学科（教員・建築士専攻科など）は選び直す手間を省くため自動で入れる。
  const handleDepartmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDepartment = e.target.value;
    setDepartment(newDepartment);

    const grades = departmentData[newDepartment]?.grades || [];
    const newGrade = grades.length === 1 ? grades[0] : '';
    setGrade(newGrade);

    const classes = newGrade ? departmentData[newDepartment]?.classes[newGrade] || [] : [];
    setClassName(classes.length === 1 ? classes[0] : '');
  };

  // 学年を変えたとき、クラスが1つしかないなら自動で入れる
  const handleGradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedGrade = e.target.value;
    setGrade(selectedGrade);

    const classes = departmentData[department]?.classes[selectedGrade] || [];
    setClassName(classes.length === 1 ? classes[0] : '');
  };

  // 入力の誤り。押す前に気づかせるためのもので、
  // 実際に止めているのは app/api/orders 側（同じ関数を使っている）。
  //
  // Boolean(name) では**空白文字だけの入力が通ってしまう**。
  // ' ' は真なので、以前はこれで確認画面まで進めた。
  const nameError = checkName(name);
  const phoneError = checkPhone(phoneNumber);

  const filled = Boolean(
    !nameError && !phoneError && department && grade && className
  );

  // 入力中はまだ間違いを出さない。1文字打った時点で赤くすると
  // 「打っている最中ずっと怒られている」状態になるので、
  // その欄から離れたときに出す。
  const [nameTouched, setNameTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 押した時点では、まだ触っていない欄の誤りも出す
    setNameTouched(true);
    setPhoneTouched(true);

    if (!filled) return;

    // 保存も整えた形で。端末に残る値とDBの値をそろえておかないと、
    // 次に開いたときの初期値と照会に使う値が食い違う。
    const newInfo = {
      name: normalizeName(name),
      phoneNumber: normalizePhone(phoneNumber),
      department,
      grade,
      className,
    };
    // 端末への保存も setUserInfo がする（OrderContext）
    setUserInfo(newInfo);

    router.push('/confirm');
  };

  return {
    name,
    setName,
    phoneNumber,
    setPhoneNumber,
    // 誤りの文言。その欄から離れる（onBlur）まで出さない
    nameError: nameTouched ? nameError : null,
    phoneError: phoneTouched ? phoneError : null,
    onNameBlur: () => setNameTouched(true),
    onPhoneBlur: () => setPhoneTouched(true),
    department,
    grade,
    className,
    setClassName,
    availableGrades,
    availableClasses,
    showGradeAndClass: hasGradeAndClass(department),
    handleDepartmentChange,
    handleGradeChange,
    filled,
    handleSubmit,
  };
}

export type RegisterFormState = ReturnType<typeof useRegisterForm>;
