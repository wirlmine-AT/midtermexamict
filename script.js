/**
 * 课堂管理工具 - 脚本逻辑
 * 负责数据管理、UI 渲染和本地持久化
 */

// 数据存储键名
const STORAGE_KEYS = {
    STUDENTS: 'class_manager_students',
    LOGS: 'class_manager_logs',
    GROUPS: 'class_manager_groups'
};

// 全局状态
let students = [];
let logs = [];
let groups = [];
let currentMode = 'individual'; // 'individual' or 'group'

// DOM 元素获取
const leaderboardTitle = document.getElementById('leaderboardTitle');
const studentListSection = document.getElementById('studentListSection');
const studentListTitle = document.getElementById('studentListTitle');
const studentListContainer = document.getElementById('studentList');
const logsListContainer = document.getElementById('logsList');
const emptyState = document.getElementById('emptyState');
const toastContainer = document.getElementById('toastContainer');

// 按钮
const addStudentBtn = document.getElementById('addStudentBtn');
const studentNameInput = document.getElementById('studentNameInput');
const groupSelect = document.getElementById('groupSelect');
const addGroupBtn = document.getElementById('addGroupBtn');
const groupNameInput = document.getElementById('groupNameInput');
const toggleModeBtn = document.getElementById('toggleModeBtn');
const toggleGroupModeBtn = document.getElementById('toggleGroupModeBtn');
const randomPickBtn = document.getElementById('randomPickBtn');
const clearLogsBtn = document.getElementById('clearLogsBtn');
const clearAllDataBtn = document.getElementById('clearAllDataBtn');


// 初始化
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderGroupSelectOptions(); // Render group select options on load
    renderAll();
    setupEventListeners();
});

/**
 * 数据管理函数
 */

// 加载本地数据
function loadData() {
    const savedStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
    const savedGroups = localStorage.getItem(STORAGE_KEYS.GROUPS);
    
    students = savedStudents ? JSON.parse(savedStudents) : [];
    logs = savedLogs ? JSON.parse(savedLogs) : [];
    groups = savedGroups ? JSON.parse(savedGroups) : [];

    // 确保至少有一个默认小组
    if (groups.length === 0) {
        groups.push({ id: "1", name: "第 1 组", score: 0 });
        saveData();
    }
}

// 保存数据到本地
function saveData() {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(groups));
}

/**
 * 辅助函数
 */

// 计算小组总分
function calculateGroupScores() {
    groups.forEach(group => {
        const groupStudents = students.filter(s => s.group === group.id);
        group.score = groupStudents.reduce((sum, s) => sum + s.score, 0);
    });
    saveData();
}

// 渲染小组选择下拉框
function renderGroupSelectOptions() {
    const groupSelect = document.getElementById('groupSelect');
    groupSelect.innerHTML = '';
    groups.forEach(group => {
        const option = document.createElement('option');
        option.value = group.id;
        option.textContent = group.name;
        groupSelect.appendChild(option);
    });
}

/**
 * 核心逻辑函数
 */

// 添加学生
function addStudent(name, groupId) {
    if (!name.trim()) return;
    
    const newStudent = {
        id: Date.now().toString(), // Ensure ID is string to match group.id
        name: name.trim(),
        group: groupId || groups[0].id, // Default to first group if none specified
        score: 0
    };
    
    students.push(newStudent);
    calculateGroupScores(); // Recalculate group scores after adding student
    saveData();
    renderAll();
}

// 添加小组
function addGroup(name) {
    if (!name.trim()) return;

    // 检查是否已存在同名小组
    if (groups.some(group => group.name === name.trim())) {
        alert('小组名称已存在！');
        return;
    }

    const newGroup = {
        id: Date.now().toString(),
        name: name.trim(),
        score: 0
    };
    groups.push(newGroup);
    saveData();
    renderGroupSelectOptions(); // 重新渲染小组选择下拉框
    renderAll();
    showToast(`小组 \'${name.trim()}\' 添加成功！`, 'success');
}

// 删除小组
function deleteGroup(id) {
    if (confirm('确定要删除该小组吗？该小组下的所有学生将被移除！')) {
        groups = groups.filter(g => g.id !== id);
        students = students.filter(s => s.group !== id); // 移除该小组下的所有学生
        calculateGroupScores();
        saveData();
        renderAll();
    }
}

// 删除学生
function deleteStudent(id) {
    if (confirm('确定要删除该学生吗？')) {
        students = students.filter(s => s.id !== id);
        saveData();
        renderAll();
    }
}

// 更改学生分数
function updateScore(studentId, amount, showFeedback = true) {
    const student = students.find(s => s.id === studentId);
    if (student) {
        student.score += amount;
        calculateGroupScores(); // Recalculate group scores after student score update
        saveData();
        renderAll();
        if (showFeedback) {
            showToast(`${student.name} ${amount > 0 ? '+' : ''}${amount} 分`, amount > 0 ? 'success' : 'danger');
            // 分数变化动画
            const studentCard = document.getElementById(`student-${student.id}`);
            if (studentCard) {
                const scoreElement = studentCard.querySelector('.student-score');
                scoreElement.classList.add('score-change');
                setTimeout(() => {
                    scoreElement.classList.remove('score-change');
                }, 300);
            }
        }
    }
}

// 记录行为
function addLog(studentId, behaviorType, scoreChange = 0) {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const timestamp = new Date().toLocaleString('zh-CN', {
        hour12: false,
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    const newLog = {
        id: Date.now(),
        studentName: student.name,
        studentId: student.id,
        group: student.group,
        type: behaviorType,
        time: timestamp
    };

    logs.push(newLog);
    
    // 如果有分数变化，则更新分数，但不显示重复的 Toast
    if (scoreChange !== 0) {
        updateScore(studentId, scoreChange, false); // 不显示 Toast
    }
    saveData();
    renderAll();
    showToast(`${student.name} ${behaviorType}`, 'info');
}

// 显示 Toast 提示
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast-message toast-${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    // 自动移除
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// 切换模式
function switchMode(mode) {
    currentMode = mode;
    
    // 更新按钮状态
    toggleModeBtn.classList.toggle('active', mode === 'individual');
    toggleGroupModeBtn.classList.toggle('active', mode === 'group');
    
    // 更新标题
    leaderboardTitle.textContent = mode === 'individual' ? '🏆 个人积分榜' : '🏆 小组积分榜';
    studentListTitle.textContent = mode === 'individual' ? '学生名单' : '小组名单';

    // 应用淡入淡出动画
    studentListSection.classList.add('section-fade-leave');
    setTimeout(() => {
        // studentListSection.style.display = mode === 'individual' ? 'block' : 'none';
        studentListSection.classList.remove('section-fade-leave');
        studentListSection.classList.add('section-fade-enter');
        renderAll();
        setTimeout(() => {
            studentListSection.classList.remove('section-fade-enter');
        }, 500);
    }, 300);
}

/**
 * UI 渲染函数
 */

// 渲染所有组件
function renderAll() {
    renderStudentList();
    renderLeaderboard();
    renderLogs();
}

// 渲染学生列表
function renderStudentList() {
    studentListContainer.innerHTML = '';

    let hasContent = false;

    if (currentMode === 'individual') {
        if (students.length > 0) {
            students.forEach(student => {
                const card = document.createElement('div');
                card.className = 'student-card';
                card.id = `student-${student.id}`;
                const groupName = groups.find(g => g.id === student.group)?.name || '未知小组';
                card.innerHTML = `
                    <div class="student-info">
                        <span class="student-name">${student.name}</span>
                        <span class="student-group">${groupName}</span>
                        <span class="student-score">${student.score} 分</span>
                        <button class="btn-delete" onclick="deleteStudent('${student.id}')" title="删除学生">🗑️</button>
                    </div>
                    <div class="score-controls">
                        <button class="btn-score btn-plus" onclick="updateScore('${student.id}', 1)">+1 分</button>
                        <button class="btn-score btn-minus" onclick="updateScore('${student.id}', -1)">-1 分</button>
                    </div>
                    <div class="behavior-actions">
                        <button class="btn-behavior speech" onclick="addLog('${student.id}', '发言', 1)">🗣️ 发言 (+1)</button>
                        <button class="btn-behavior good" onclick="addLog('${student.id}', '表现好', 2)">🌟 表现好 (+2)</button>
                        <button class="btn-behavior bad" onclick="addLog('${student.id}', '违纪', -1)">❌ 违纪 (-1)</button>
                    </div>
                `;
                studentListContainer.appendChild(card);
            });
            hasContent = true;
        }
    } else { // group mode
        if (groups.length > 0) {
            groups.forEach(group => {
                const card = document.createElement('div');
                card.className = 'group-card';
                card.id = `group-${group.id}`;
                card.innerHTML = `
                    <div class="group-info">
                        <span class="group-name">${group.name}</span>
                        <span class="group-score">${group.score} 分</span>
                        <button class="btn-delete" onclick="deleteGroup('${group.id}')" title="删除小组">🗑️</button>
                    </div>
                    <div class="group-members">
                        <h4>成员:</h4>
                        <ul>
                            ${students.filter(s => s.group === group.id).map(s => `<li>${s.name} (${s.score}分)</li>`).join('')}
                        </ul>
                    </div>
                `;
                studentListContainer.appendChild(card);
            });
            hasContent = true;
        }
    }

    if (hasContent) {
        emptyState.style.display = 'none';
    } else {
        emptyState.style.display = 'block';
    }
}

// 渲染排行榜
function renderLeaderboard() {
    const leaderboardContainer = document.getElementById('leaderboard');
    leaderboardContainer.innerHTML = '';

    let dataToRender = [];
    let titleKey = '';

    if (currentMode === 'individual') {
        // 按分数降序排列，取前三名
        dataToRender = [...students].sort((a, b) => b.score - a.score);
        titleKey = 'name';
    } else { // group mode
        // 按小组分数降序排列，取前三名
        dataToRender = [...groups].sort((a, b) => b.score - a.score);
        titleKey = 'name';
    }
    
    const top3 = dataToRender.slice(0, 3);

    top3.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = `leader-card rank-${index + 1}`;
        card.innerHTML = `
            <span class="rank">第 ${index + 1} 名</span>
            <div class="name">${item[titleKey]}</div>
            <div class="score">${item.score} 分</div>
        `;
        leaderboardContainer.appendChild(card);
    });

    if (top3.length === 0) {
        leaderboardContainer.innerHTML = '<p style="color: #999;">暂无排名数据</p>';
    }
}

// 渲染日志
function renderLogs() {
    logsListContainer.innerHTML = '';

    let filteredLogs = [];
    if (currentMode === 'individual') {
        filteredLogs = logs.filter(log => log.studentId); // Only show student-specific logs
    } else { // group mode
        // In group mode, show logs for all students, but indicate group
        filteredLogs = logs;
    }

    // 显示最近的 15 条记录
    const recentLogs = filteredLogs.slice(-15);

    recentLogs.reverse().forEach(log => {
        const logItem = document.createElement('div');
        const groupName = groups.find(g => g.id === log.group)?.name || '未知小组';
        logItem.className = `log-item ${log.type === '发言' ? 'speech' : log.type === '表现好' ? 'good' : log.type === '违纪' ? 'bad' : ''}`;
        logItem.innerHTML = `
            <span class="log-time">${log.time}</span>
            <span class="log-detail">${log.studentName} (${groupName}) 因 ${log.type}</span>
        `;
        logsListContainer.appendChild(logItem);
    });

    if (recentLogs.length === 0) {
        logsListContainer.innerHTML = '<p style="color: #999;">暂无行为记录</p>';
    }
}

// 随机点名
let lastPickedStudentId = null;
function randomPickStudent() {
    if (students.length === 0) {
        showToast('没有学生，无法点名！', 'warning');
        return;
    }

    let availableStudents = students;
    // 避免连续两次点到同一个学生
    if (students.length > 1 && lastPickedStudentId) {
        availableStudents = students.filter(s => s.id !== lastPickedStudentId);
    }
    
    const randomIndex = Math.floor(Math.random() * availableStudents.length);
    const pickedStudent = availableStudents[randomIndex];

    if (pickedStudent) {
        lastPickedStudentId = pickedStudent.id;
        // 移除之前的高亮
        document.querySelectorAll('.student-card.highlight').forEach(card => {
            card.classList.remove('highlight');
        });
        // 高亮当前学生
        const studentCard = document.getElementById(`student-${pickedStudent.id}`);
        if (studentCard) {
            studentCard.classList.add('highlight');
            studentCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        showToast(`请 ${pickedStudent.name} 回答！`, 'info');
    }
}

// 清空日志
function clearLogs() {
    if (confirm('确定要清空所有行为日志吗？此操作不可撤销！')) {
        logs = [];
        saveData();
        renderAll();
        showToast('所有日志已清空', 'info');
    }
}

// 清空所有数据
function clearAllData() {
    if (confirm('确定要清空所有学生、小组和日志数据吗？此操作不可撤销！')) {
        localStorage.clear();
        students = [];
        logs = [];
        groups = [{ id: "1", name: "第 1 组", score: 0 }]; // 重置一个默认小组
        saveData();
        renderAll();
        showToast('所有数据已清空并重置', 'info');
    }
}

/**
 * 事件监听
 */
function setupEventListeners() {
    addStudentBtn.addEventListener('click', () => {
        addStudent(studentNameInput.value, groupSelect.value);
        studentNameInput.value = '';
    });

    toggleModeBtn.addEventListener('click', () => switchMode('individual'));
    toggleGroupModeBtn.addEventListener('click', () => switchMode('group'));

    // 新增：添加小组按钮事件
    addGroupBtn.addEventListener('click', () => {
        addGroup(groupNameInput.value);
        groupNameInput.value = '';
    });

    // 顶部操作按钮
    randomPickBtn.addEventListener('click', randomPickStudent);
    clearLogsBtn.addEventListener('click', clearLogs);
    clearAllDataBtn.addEventListener('click', clearAllData);

    // 回车键支持 (添加学生)
    studentNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addStudentBtn.click();
        }
    });

    // 回车键支持 (添加小组)
    groupNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addGroupBtn.click();
        }
    });
}
