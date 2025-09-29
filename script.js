class SensoryProcessingTest {
    constructor() {
        this.testData = null;
        this.currentQuestionIndex = 0;
        this.answers = {};
        // 延迟初始化，确保DOM完全准备好
        setTimeout(() => this.init(), 50);
    }

    async init() {
        try {
            console.log('开始加载测试数据...');
            
            // 优先使用内嵌的完整数据
            if (typeof SENSORY_TEST_DATA !== 'undefined') {
                console.log('使用内嵌的完整数据');
                this.testData = SENSORY_TEST_DATA;
            } else {
                // 如果内嵌数据不可用，尝试从JSON文件加载
                console.log('尝试从JSON文件加载数据');
                const response = await fetch('./数据.json');
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                this.testData = await response.json();
            }
            
            console.log('测试数据加载成功');
            
            // 验证数据结构
            const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
            console.log('有效题目数量:', validQuestions.length);
            
            this.setupEventListeners();
            this.updateProgress();
        } catch (error) {
            console.error('加载测试数据失败:', error);
            alert('数据加载失败，请检查文件是否完整或刷新页面重试');
        }
    }

    setupEventListeners() {
        console.log('设置事件监听器');
        
        const startBtn = document.getElementById('startBtn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('点击开始测试按钮');
                this.startTest();
            });
        } else {
            console.error('找不到开始按钮');
        }

        const demoBtn = document.getElementById('demoBtn');
        if (demoBtn) {
            demoBtn.addEventListener('click', () => {
                console.log('点击模拟数据按钮');
                this.loadDemoData();
            });
        }
        
        document.getElementById('prevBtn').addEventListener('click', () => this.previousQuestion());
        document.getElementById('nextBtn').addEventListener('click', () => this.nextQuestion());
        document.getElementById('submitBtn').addEventListener('click', () => this.submitTest());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartTest());
        document.getElementById('printBtn').addEventListener('click', () => this.printResults());

        // 监听答案选择
        document.addEventListener('change', (e) => {
            if (e.target.name === 'answer') {
                this.saveAnswer(e.target.value);
                this.updateNavigationButtons();
            }
        });
    }

    startTest() {
        console.log('开始测试');
        this.showScreen('testScreen');
        this.displayQuestion();
    }

    displayQuestion() {
        if (!this.testData || !this.testData.Caregiver) {
            console.error('测试数据未加载');
            return;
        }

        // 过滤出有效的题目（有题号的）
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        const question = validQuestions[this.currentQuestionIndex];
        
        if (!question) {
            console.error('无法找到题目:', this.currentQuestionIndex, '总题目数:', validQuestions.length);
            return;
        }

        console.log('显示题目:', question.題號, question['__EMPTY']);

        // 更新题目编号和类别
        document.getElementById('questionNumber').textContent = `题目 ${question.題號}/${validQuestions.length}`;
        
        // 确定类别
        const category = this.getQuestionCategory(parseInt(question.題號));
        document.getElementById('questionCategory').textContent = category;

        // 显示英文和中文题目
        document.getElementById('questionTextEn').textContent = question['AUDITORY Processing'] || '';
        document.getElementById('questionTextCn').textContent = question['__EMPTY'] || '';

        // 恢复之前的答案
        const savedAnswer = this.answers[question.題號];
        const radioButtons = document.querySelectorAll('input[name="answer"]');
        radioButtons.forEach(radio => {
            radio.checked = radio.value === savedAnswer;
        });

        this.updateNavigationButtons();
        this.updateProgress();
    }

    getQuestionCategory(questionNum) {
        if (questionNum >= 1 && questionNum <= 8) return '听觉处理';
        if (questionNum >= 9 && questionNum <= 15) return '视觉处理';
        if (questionNum >= 16 && questionNum <= 26) return '触觉处理';
        if (questionNum >= 27 && questionNum <= 34) return '动作处理';
        if (questionNum >= 35 && questionNum <= 42) return '身体姿势';
        if (questionNum >= 43 && questionNum <= 52) return '口腔感觉';
        if (questionNum >= 53 && questionNum <= 61) return '行为相关';
        if (questionNum >= 62 && questionNum <= 75) return '社会情绪';
        if (questionNum >= 76 && questionNum <= 86) return '注意相关';
        return '其他';
    }

    saveAnswer(value) {
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        const question = validQuestions[this.currentQuestionIndex];
        if (question && question.題號) {
            this.answers[question.題號] = value;
        }
    }

    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.displayQuestion();
        }
    }

    nextQuestion() {
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        if (this.currentQuestionIndex < validQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion();
        }
    }

    updateNavigationButtons() {
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const submitBtn = document.getElementById('submitBtn');

        prevBtn.disabled = this.currentQuestionIndex === 0;
        
        if (this.currentQuestionIndex === validQuestions.length - 1) {
            nextBtn.style.display = 'none';
            submitBtn.style.display = 'inline-block';
        } else {
            nextBtn.style.display = 'inline-block';
            submitBtn.style.display = 'none';
        }

        // 检查当前题目是否已回答
        const currentQuestion = validQuestions[this.currentQuestionIndex];
        const hasAnswer = currentQuestion && this.answers[currentQuestion.題號];
        nextBtn.disabled = !hasAnswer;
        submitBtn.disabled = !this.allQuestionsAnswered();
    }

    allQuestionsAnswered() {
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        return Object.keys(this.answers).length === validQuestions.length;
    }

    updateProgress() {
        if (!this.testData || !this.testData.Caregiver) {
            document.getElementById('progressDisplay').textContent = '进度: 0/86';
            return;
        }
        
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        const answeredQuestions = Object.keys(this.answers).length;
        document.getElementById('progressDisplay').textContent = `进度: ${answeredQuestions}/${validQuestions.length}`;
    }

    submitTest() {
        if (!this.allQuestionsAnswered()) {
            alert('请完成所有题目后再提交');
            return;
        }

        this.calculateResults();
        this.showScreen('resultScreen');
    }

    calculateResults() {
        const results = this.calculateScores();
        this.displayResults(results);
        
        // 如果是模拟数据，添加标识
        if (this.isDemoMode) {
            this.addDemoIndicator();
        }
    }

    addDemoIndicator() {
        const resultContainer = document.querySelector('.result-container');
        if (resultContainer) {
            const demoIndicator = document.createElement('div');
            demoIndicator.className = 'demo-indicator';
            demoIndicator.innerHTML = `
                <div class="demo-badge">
                    <span class="demo-icon">🎯</span>
                    <div class="demo-text">
                        <strong>模拟数据演示</strong>
                        <p>此结果基于模拟数据生成，仅供演示参考</p>
                    </div>
                </div>
            `;
            
            // 插入到标题后面
            const title = resultContainer.querySelector('h2');
            if (title) {
                title.insertAdjacentElement('afterend', demoIndicator);
            }
        }
    }

    calculateScores() {
        // 计算各个维度的得分
        const scores = {
            auditory: 0,
            visual: 0,
            touch: 0,
            movement: 0,
            bodyPosition: 0,
            oral: 0,
            conduct: 0,
            social: 0,
            attention: 0,
            seeking: 0,
            avoiding: 0,
            sensitivity: 0,
            registration: 0
        };

        // 根据JSON中的计分表来计算得分
        const scoringTable = this.testData.Caregiver計分;
        
        // 根据题号分类计算得分
        for (const [questionNum, answer] of Object.entries(this.answers)) {
            const score = parseInt(answer);
            const num = parseInt(questionNum);

            // 各感觉系统得分
            if (num >= 1 && num <= 8) scores.auditory += score;
            else if (num >= 9 && num <= 15) scores.visual += score;
            else if (num >= 16 && num <= 26) scores.touch += score;
            else if (num >= 27 && num <= 34) scores.movement += score;
            else if (num >= 35 && num <= 42) scores.bodyPosition += score;
            else if (num >= 43 && num <= 52) scores.oral += score;
            else if (num >= 53 && num <= 61) scores.conduct += score;
            else if (num >= 62 && num <= 75) scores.social += score;
            else if (num >= 76 && num <= 86) scores.attention += score;

            // 四象限得分（根据数据中的象限标记）
            const question = this.testData.Caregiver.find(q => q.題號 === questionNum);
            if (question && question.象限) {
                switch (question.象限) {
                    case 'SK': scores.seeking += score; break;
                    case 'AV': scores.avoiding += score; break;
                    case 'SN': scores.sensitivity += score; break;
                    case 'RG': scores.registration += score; break;
                }
            }
        }

        return scores;
    }

    displayResults(scores) {
        this.displayPatternResults(scores);
        this.displaySystemResults(scores);
        this.displayRecommendations(scores);
        this.createVisualCharts(scores);
    }

    displayPatternResults(scores) {
        const patternContainer = document.getElementById('patternResults');
        const patterns = [
            { name: '寻求者', subtitle: 'Seeking', score: scores.seeking, key: 'seeking', color: '#10B981', icon: '🎯' },
            { name: '逃避者', subtitle: 'Avoiding', score: scores.avoiding, key: 'avoiding', color: '#F59E0B', icon: '🛡️' },
            { name: '敏感者', subtitle: 'Sensitivity', score: scores.sensitivity, key: 'sensitivity', color: '#EF4444', icon: '⚡' },
            { name: '登录者', subtitle: 'Registration', score: scores.registration, key: 'registration', color: '#3B82F6', icon: '📡' }
        ];

        patternContainer.innerHTML = `
            <div class="modern-chart-container">
                <div class="radar-chart-wrapper">
                    <div class="chart-title">感觉处理模式雷达图</div>
                    <div class="radar-chart" id="radarChart">
                        <svg viewBox="0 0 320 320" class="radar-svg">
                            <!-- 背景网格 -->
                            <defs>
                                <radialGradient id="radarGradient" cx="50%" cy="50%" r="50%">
                                    <stop offset="0%" style="stop-color:#ffffff;stop-opacity:0.8" />
                                    <stop offset="100%" style="stop-color:#f8fafc;stop-opacity:0.2" />
                                </radialGradient>
                            </defs>
                            <circle cx="160" cy="160" r="120" fill="url(#radarGradient)" stroke="#e2e8f0" stroke-width="1"/>
                            <circle cx="160" cy="160" r="90" fill="none" stroke="#e2e8f0" stroke-width="1"/>
                            <circle cx="160" cy="160" r="60" fill="none" stroke="#e2e8f0" stroke-width="1"/>
                            <circle cx="160" cy="160" r="30" fill="none" stroke="#e2e8f0" stroke-width="1"/>
                            
                            <!-- 轴线 -->
                            <line x1="160" y1="40" x2="160" y2="280" stroke="#cbd5e0" stroke-width="1"/>
                            <line x1="40" y1="160" x2="280" y2="160" stroke="#cbd5e0" stroke-width="1"/>
                            <line x1="73" y1="73" x2="247" y2="247" stroke="#cbd5e0" stroke-width="1"/>
                            <line x1="247" y1="73" x2="73" y2="247" stroke="#cbd5e0" stroke-width="1"/>
                            
                            <!-- 数据多边形 -->
                            <polygon id="dataPolygon" fill="rgba(59, 130, 246, 0.2)" stroke="#3B82F6" stroke-width="2"/>
                            
                            <!-- 数据点 -->
                            <g id="dataPoints"></g>
                            
                            <!-- 标签 -->
                            <text x="160" y="25" text-anchor="middle" class="radar-label" font-weight="600">寻求者</text>
                            <text x="160" y="15" text-anchor="middle" class="radar-label-sub">Seeking</text>
                            
                            <text x="295" y="160" text-anchor="start" class="radar-label" font-weight="600">逃避者</text>
                            <text x="295" y="172" text-anchor="start" class="radar-label-sub">Avoiding</text>
                            
                            <text x="160" y="300" text-anchor="middle" class="radar-label" font-weight="600">敏感者</text>
                            <text x="160" y="310" text-anchor="middle" class="radar-label-sub">Sensitivity</text>
                            
                            <text x="25" y="160" text-anchor="end" class="radar-label" font-weight="600">登录者</text>
                            <text x="25" y="172" text-anchor="end" class="radar-label-sub">Registration</text>
                        </svg>
                    </div>
                </div>
            </div>
            <div class="pattern-cards">
                ${patterns.map((pattern, index) => {
                    const level = this.getPatternLevel(pattern.key, pattern.score);
                    const levelClass = this.getLevelClass(level);
                    const maxScore = pattern.key === 'registration' ? 110 : (pattern.key === 'avoiding' ? 100 : 95);
                    const percentage = Math.min((pattern.score / maxScore) * 100, 100);
                    
                    return `
                        <div class="pattern-card" style="--delay: ${index * 0.1}s">
                            <div class="card-header">
                                <div class="icon-wrapper" style="background: ${pattern.color}20">
                                    <span class="pattern-icon">${pattern.icon}</span>
                                </div>
                                <div class="title-group">
                                    <h4 class="pattern-title">${pattern.name}</h4>
                                    <span class="pattern-subtitle">${pattern.subtitle}</span>
                                </div>
                                <div class="score-display">
                                    <span class="score-number">${pattern.score}</span>
                                    <span class="score-unit">分</span>
                                </div>
                            </div>
                            
                            <div class="modern-progress">
                                <div class="progress-track">
                                    <div class="progress-bar-modern" 
                                         style="width: ${percentage}%; background: linear-gradient(90deg, ${pattern.color}40, ${pattern.color})">
                                    </div>
                                </div>
                                <div class="progress-labels">
                                    <span>0</span>
                                    <span>${maxScore}</span>
                                </div>
                            </div>
                            
                            <div class="level-indicator">
                                <span class="level-badge ${levelClass}">${level}</span>
                            </div>
                            
                            <p class="pattern-description">${this.getPatternDescription(pattern.key, level)}</p>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        
        // 绘制雷达图数据
        this.drawModernRadarChart(patterns);
    }

    displaySystemResults(scores) {
        const systemContainer = document.getElementById('systemResults');
        const systems = [
            { name: '听觉处理', score: scores.auditory, key: 'auditory', color: '#8B5CF6', icon: '👂', desc: '声音感知与处理' },
            { name: '视觉处理', score: scores.visual, key: 'visual', color: '#06B6D4', icon: '👁️', desc: '视觉信息处理' },
            { name: '触觉处理', score: scores.touch, key: 'touch', color: '#10B981', icon: '✋', desc: '触觉感受能力' },
            { name: '动作处理', score: scores.movement, key: 'movement', color: '#F59E0B', icon: '🏃', desc: '运动协调能力' },
            { name: '身体姿势', score: scores.bodyPosition, key: 'bodyPosition', color: '#EF4444', icon: '🧘', desc: '姿势控制能力' },
            { name: '口腔感觉', score: scores.oral, key: 'oral', color: '#EC4899', icon: '👄', desc: '口腔感觉处理' },
            { name: '行为相关', score: scores.conduct, key: 'conduct', color: '#6366F1', icon: '🎭', desc: '行为表现模式' },
            { name: '社会情绪', score: scores.social, key: 'social', color: '#14B8A6', icon: '😊', desc: '社交情绪能力' },
            { name: '注意相关', score: scores.attention, key: 'attention', color: '#84CC16', icon: '🎯', desc: '注意力集中度' }
        ];

        systemContainer.innerHTML = `
            <div class="systems-overview">
                <div class="chart-container-modern">
                    <div class="chart-title">感觉系统综合分析</div>
                    <div class="bar-chart-modern" id="modernBarChart">
                        ${systems.map((system, index) => {
                            const maxScore = this.getMaxScore(system.key);
                            const percentage = Math.min((system.score / maxScore) * 100, 100);
                            const level = this.getSystemLevel(system.key, system.score);
                            
                            return `
                                <div class="bar-item" style="--delay: ${index * 0.1}s">
                                    <div class="bar-header">
                                        <span class="system-icon">${system.icon}</span>
                                        <div class="bar-info">
                                            <div class="bar-title-group">
                                                <span class="bar-label">${system.name}</span>
                                                <span class="bar-level ${this.getLevelClass(level)}">${level}</span>
                                            </div>
                                            <div class="bar-score-group">
                                                <span class="bar-score">${system.score}</span>
                                                <span class="bar-max">/${maxScore}</span>
                                                <span class="bar-percentage">(${Math.round(percentage)}%)</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="bar-container">
                                        <div class="bar-background">
                                            <div class="bar-fill" 
                                                 style="width: ${percentage}%; background: linear-gradient(90deg, ${system.color}60, ${system.color}); --delay: ${index * 0.1}s">
                                                <div class="bar-glow" style="background: ${system.color}"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>

        `;
    }

    getPatternLevel(patternKey, score) {
        // 使用内嵌的评分标准
        const ranges = typeof SCORING_STANDARDS !== 'undefined' 
            ? SCORING_STANDARDS.patterns 
            : {
                seeking: { muchHigh: 61, high: 48, typical: 28, below: 7, muchBelow: 0 },
                avoiding: { muchHigh: 60, high: 47, typical: 21, below: 8, muchBelow: 0 },
                sensitivity: { muchHigh: 54, high: 43, typical: 18, below: 7, muchBelow: 0 },
                registration: { muchHigh: 56, high: 44, typical: 19, below: 7, muchBelow: 0 }
            };

        const range = ranges[patternKey];
        if (!range) return '与他人相仿';
        
        if (score >= range.muchHigh) return '极高于他人';
        if (score >= range.high) return '高于他人';
        if (score >= range.typical) return '与他人相仿';
        if (score >= range.below) return '少于他人';
        return '极少于他人';
    }

    getSystemLevel(systemKey, score) {
        // 使用内嵌的评分标准
        const ranges = typeof SCORING_STANDARDS !== 'undefined' 
            ? SCORING_STANDARDS.systems 
            : {
                auditory: { muchHigh: 32, high: 25, typical: 10, below: 3, muchBelow: 0 },
                visual: { muchHigh: 22, high: 18, typical: 9, below: 5, muchBelow: 0 },
                touch: { muchHigh: 29, high: 22, typical: 8, below: 1, muchBelow: 0 },
                movement: { muchHigh: 25, high: 19, typical: 7, below: 2, muchBelow: 0 },
                bodyPosition: { muchHigh: 20, high: 16, typical: 5, below: 1, muchBelow: 0 },
                oral: { muchHigh: 33, high: 25, typical: 8, below: 0, muchBelow: 0 },
                conduct: { muchHigh: 30, high: 23, typical: 9, below: 2, muchBelow: 0 },
                social: { muchHigh: 42, high: 32, typical: 13, below: 3, muchBelow: 0 },
                attention: { muchHigh: 32, high: 25, typical: 9, below: 1, muchBelow: 0 }
            };

        const range = ranges[systemKey];
        if (!range) return '与他人相仿';
        
        if (score >= range.muchHigh) return '极高于他人';
        if (score >= range.high) return '高于他人';
        if (score >= range.typical) return '与他人相仿';
        if (score >= range.below) return '少于他人';
        return '极少于他人';
    }

    getLevelClass(level) {
        switch (level) {
            case '极高于他人': return 'score-high';
            case '高于他人': return 'score-above';
            case '与他人相仿': return 'score-typical';
            case '少于他人': return 'score-below';
            case '极少于他人': return 'score-much-below';
            default: return 'score-typical';
        }
    }

    getPatternDescription(patternKey, level) {
        const descriptions = {
            seeking: {
                '极高于他人': '孩子强烈寻求感觉刺激，可能表现为过度活跃',
                '高于他人': '孩子比同龄人更需要感觉刺激',
                '与他人相仿': '孩子的感觉寻求行为在正常范围内',
                '少于他人': '孩子较少主动寻求感觉刺激',
                '极少于他人': '孩子很少表现出感觉寻求行为'
            },
            avoiding: {
                '极高于他人': '孩子强烈回避感觉刺激，可能影响日常活动',
                '高于他人': '孩子比同龄人更容易回避某些感觉',
                '与他人相仿': '孩子的感觉回避行为在正常范围内',
                '少于他人': '孩子较少表现出感觉回避行为',
                '极少于他人': '孩子很少回避感觉刺激'
            },
            sensitivity: {
                '极高于他人': '孩子对感觉刺激极其敏感，容易过度反应',
                '高于他人': '孩子比同龄人对感觉更敏感',
                '与他人相仿': '孩子的感觉敏感度在正常范围内',
                '少于他人': '孩子对感觉刺激不太敏感',
                '极少于他人': '孩子对感觉刺激反应迟钝'
            },
            registration: {
                '极高于他人': '孩子很难注意到环境中的感觉信息',
                '高于他人': '孩子比同龄人更难察觉感觉刺激',
                '与他人相仿': '孩子的感觉登录能力在正常范围内',
                '少于他人': '孩子能较好地察觉感觉刺激',
                '极少于他人': '孩子对感觉刺激有很好的察觉能力'
            }
        };

        return descriptions[patternKey]?.[level] || '';
    }

    displayRecommendations(scores) {
        const recommendationContainer = document.getElementById('recommendationText');
        let recommendations = [];

        // 根据得分生成建议
        if (scores.seeking >= 48) {
            recommendations.push('• 为孩子提供充足的感觉刺激活动，如跳跃、旋转、重压等');
            recommendations.push('• 建立规律的感觉活动时间表');
        }

        if (scores.avoiding >= 47) {
            recommendations.push('• 逐步引入感觉刺激，避免突然的强烈刺激');
            recommendations.push('• 创造安全、可预测的环境');
        }

        if (scores.sensitivity >= 43) {
            recommendations.push('• 调整环境中的感觉刺激强度');
            recommendations.push('• 教授孩子自我调节策略');
        }

        if (scores.registration >= 44) {
            recommendations.push('• 增强感觉刺激的强度和对比度');
            recommendations.push('• 使用多感官提示来吸引注意');
        }

        if (recommendations.length === 0) {
            recommendations.push('• 孩子的感觉处理能力在正常范围内');
            recommendations.push('• 继续观察并支持孩子的感觉发展');
        }

        recommendations.push('• 如有疑虑，建议咨询专业的职能治疗师');
        recommendations.push('• 定期重新评估孩子的感觉处理能力');

        recommendationContainer.innerHTML = recommendations.join('<br>');
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    }

    restartTest() {
        this.currentQuestionIndex = 0;
        this.answers = {};
        this.isDemoMode = false; // 重置演示模式
        this.showScreen('startScreen');
        this.updateProgress();
        
        // 移除可能存在的演示标识
        const demoIndicator = document.querySelector('.demo-indicator');
        if (demoIndicator) {
            demoIndicator.remove();
        }
    }

    printResults() {
        window.print();
    }

    getMaxScore(systemKey) {
        const maxScores = {
            auditory: 40, visual: 35, touch: 55, movement: 40,
            bodyPosition: 40, oral: 50, conduct: 45, social: 70, attention: 55
        };
        return maxScores[systemKey] || 50;
    }

    initCircularProgress() {
        const circles = document.querySelectorAll('.circular-progress');
        circles.forEach(circle => {
            const percentage = circle.dataset.percentage;
            const progressCircle = circle.querySelector('.progress-circle');
            
            // 创建SVG圆形进度条
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('width', '80');
            svg.setAttribute('height', '80');
            svg.setAttribute('viewBox', '0 0 80 80');
            
            const backgroundCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            backgroundCircle.setAttribute('cx', '40');
            backgroundCircle.setAttribute('cy', '40');
            backgroundCircle.setAttribute('r', '35');
            backgroundCircle.setAttribute('fill', 'none');
            backgroundCircle.setAttribute('stroke', '#e0e0e0');
            backgroundCircle.setAttribute('stroke-width', '6');
            
            const progressArc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            progressArc.setAttribute('cx', '40');
            progressArc.setAttribute('cy', '40');
            progressArc.setAttribute('r', '35');
            progressArc.setAttribute('fill', 'none');
            progressArc.setAttribute('stroke', getComputedStyle(circle).getPropertyValue('--color'));
            progressArc.setAttribute('stroke-width', '6');
            progressArc.setAttribute('stroke-linecap', 'round');
            progressArc.setAttribute('stroke-dasharray', '220');
            progressArc.setAttribute('stroke-dashoffset', 220 - (220 * percentage / 100));
            progressArc.setAttribute('transform', 'rotate(-90 40 40)');
            
            svg.appendChild(backgroundCircle);
            svg.appendChild(progressArc);
            progressCircle.insertBefore(svg, progressCircle.firstChild);
        });
    }

    createVisualCharts(scores) {
        // 现代化图表已经通过CSS和SVG实现，不需要Canvas
        setTimeout(() => {
            this.animateCharts();
        }, 100);
    }

    drawModernRadarChart(patterns) {
        const polygon = document.getElementById('dataPolygon');
        const pointsGroup = document.getElementById('dataPoints');
        
        if (!polygon || !pointsGroup) return;
        
        const centerX = 160;
        const centerY = 160;
        const maxRadius = 120;
        
        let points = [];
        let svgPoints = '';
        
        patterns.forEach((pattern, index) => {
            const angle = (index * 2 * Math.PI / patterns.length) - Math.PI / 2;
            const maxScore = pattern.key === 'registration' ? 110 : (pattern.key === 'avoiding' ? 100 : 95);
            const normalizedScore = Math.min(pattern.score / maxScore, 1);
            const radius = maxRadius * normalizedScore;
            
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            
            points.push(`${x},${y}`);
            
            // 创建数据点
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', pattern.color);
            circle.setAttribute('stroke', '#ffffff');
            circle.setAttribute('stroke-width', '2');
            circle.classList.add('radar-point');
            circle.style.animationDelay = `${index * 0.1}s`;
            
            pointsGroup.appendChild(circle);
        });
        
        polygon.setAttribute('points', points.join(' '));
        
        // 添加动画
        setTimeout(() => {
            polygon.style.opacity = '1';
            polygon.style.transform = 'scale(1)';
        }, 200);
    }

    animateCharts() {
        // 动画进度条
        const progressBars = document.querySelectorAll('.progress-bar-modern, .bar-fill');
        progressBars.forEach((bar, index) => {
            setTimeout(() => {
                bar.style.transform = 'scaleX(1)';
            }, index * 100);
        });
        
        // 动画圆形进度
        const circles = document.querySelectorAll('.progress-circle-path');
        circles.forEach((circle, index) => {
            setTimeout(() => {
                circle.style.strokeDashoffset = circle.getAttribute('stroke-dashoffset');
            }, index * 150);
        });
    }

    generateDemoData() {
        // 生成模拟答案数据，模拟一个有轻度感统问题的孩子
        const demoAnswers = {};
        const validQuestions = this.testData.Caregiver.filter(q => q.題號 && q.題號.trim() !== '');
        
        validQuestions.forEach(question => {
            const questionNum = parseInt(question.題號);
            let score;
            
            // 根据象限和题目类型生成不同的模拟分数
            if (question.象限 === 'AV') {
                // 逃避者 - 模拟中等偏高的回避行为
                score = Math.floor(Math.random() * 2) + 3; // 3-4分
            } else if (question.象限 === 'SN') {
                // 敏感者 - 模拟中等的敏感性
                score = Math.floor(Math.random() * 2) + 2; // 2-3分
            } else if (question.象限 === 'SK') {
                // 寻求者 - 模拟较高的寻求行为
                score = Math.floor(Math.random() * 2) + 4; // 4-5分
            } else if (question.象限 === 'RG') {
                // 登录者 - 模拟中等偏低的登录能力
                score = Math.floor(Math.random() * 2) + 2; // 2-3分
            } else {
                // 没有象限标记的题目，随机生成
                score = Math.floor(Math.random() * 3) + 2; // 2-4分
            }
            
            // 添加一些随机性，让数据更真实
            if (Math.random() < 0.2) {
                score = Math.max(1, Math.min(5, score + (Math.random() < 0.5 ? -1 : 1)));
            }
            
            demoAnswers[question.題號] = score.toString();
        });
        
        return demoAnswers;
    }

    loadDemoData() {
        // 确认用户想要使用模拟数据
        const confirmed = confirm(
            '🎯 使用模拟数据功能\n\n' +
            '这将使用预设的模拟答案直接生成测评结果，用于演示和预览。\n' +
            '模拟数据基于一个有轻度感统特点的儿童案例。\n\n' +
            '点击"确定"继续，或"取消"返回正常测评。'
        );
        
        if (!confirmed) {
            return;
        }
        
        console.log('加载模拟数据');
        
        // 标记为演示模式
        this.isDemoMode = true;
        
        // 生成模拟答案
        this.answers = this.generateDemoData();
        
        // 显示加载动画
        this.showLoadingAnimation();
        
        // 延迟显示结果，模拟处理时间
        setTimeout(() => {
            this.calculateResults();
            this.showScreen('resultScreen');
        }, 2000);
    }

    showLoadingAnimation() {
        // 显示加载屏幕
        const loadingScreen = document.createElement('div');
        loadingScreen.id = 'loadingScreen';
        loadingScreen.className = 'screen active';
        loadingScreen.innerHTML = `
            <div class="loading-container">
                <div class="loading-animation">
                    <div class="loading-spinner"></div>
                    <h2>正在分析模拟数据...</h2>
                    <p class="loading-text">正在处理86道题目的答案</p>
                    <div class="loading-progress">
                        <div class="progress-bar-loading"></div>
                    </div>
                    <p class="loading-note">💡 这是基于模拟数据的演示结果</p>
                </div>
            </div>
        `;
        
        // 隐藏其他屏幕
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        
        // 添加加载屏幕
        document.querySelector('.test-content').appendChild(loadingScreen);
        
        // 动画进度条
        setTimeout(() => {
            const progressBar = loadingScreen.querySelector('.progress-bar-loading');
            if (progressBar) {
                progressBar.style.width = '100%';
            }
        }, 100);
        
        // 移除加载屏幕
        setTimeout(() => {
            loadingScreen.remove();
        }, 2000);
    }

    createPatternRadarChart(scores) {
        const canvas = document.getElementById('patternChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = 150;
        
        const patterns = [
            { name: '寻求者', score: scores.seeking, color: '#4CAF50', max: 95 },
            { name: '逃避者', score: scores.avoiding, color: '#FF9800', max: 100 },
            { name: '敏感者', score: scores.sensitivity, color: '#F44336', max: 95 },
            { name: '登录者', score: scores.registration, color: '#2196F3', max: 110 }
        ];
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制背景网格
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
            ctx.beginPath();
            ctx.arc(centerX, centerY, (radius / 5) * i, 0, 2 * Math.PI);
            ctx.stroke();
        }
        
        // 绘制轴线
        patterns.forEach((pattern, index) => {
            const angle = (index * 2 * Math.PI) / patterns.length - Math.PI / 2;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(x, y);
            ctx.stroke();
            
            // 绘制标签
            ctx.fillStyle = '#333';
            ctx.font = '14px Arial';
            ctx.textAlign = 'center';
            const labelX = centerX + Math.cos(angle) * (radius + 20);
            const labelY = centerY + Math.sin(angle) * (radius + 20);
            ctx.fillText(pattern.name, labelX, labelY);
        });
        
        // 绘制数据多边形
        ctx.beginPath();
        patterns.forEach((pattern, index) => {
            const angle = (index * 2 * Math.PI) / patterns.length - Math.PI / 2;
            const normalizedScore = Math.min(pattern.score / pattern.max, 1);
            const x = centerX + Math.cos(angle) * radius * normalizedScore;
            const y = centerY + Math.sin(angle) * radius * normalizedScore;
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(33, 150, 243, 0.3)';
        ctx.fill();
        ctx.strokeStyle = '#2196F3';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // 绘制数据点
        patterns.forEach((pattern, index) => {
            const angle = (index * 2 * Math.PI) / patterns.length - Math.PI / 2;
            const normalizedScore = Math.min(pattern.score / pattern.max, 1);
            const x = centerX + Math.cos(angle) * radius * normalizedScore;
            const y = centerY + Math.sin(angle) * radius * normalizedScore;
            
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fillStyle = pattern.color;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
    }

    createSystemBarChart(scores) {
        const canvas = document.getElementById('systemChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const systems = [
            { name: '听觉', score: scores.auditory, max: 40, color: '#E91E63' },
            { name: '视觉', score: scores.visual, max: 35, color: '#9C27B0' },
            { name: '触觉', score: scores.touch, max: 55, color: '#673AB7' },
            { name: '动作', score: scores.movement, max: 40, color: '#3F51B5' },
            { name: '姿势', score: scores.bodyPosition, max: 40, color: '#2196F3' },
            { name: '口腔', score: scores.oral, max: 50, color: '#03A9F4' },
            { name: '行为', score: scores.conduct, max: 45, color: '#00BCD4' },
            { name: '情绪', score: scores.social, max: 70, color: '#009688' },
            { name: '注意', score: scores.attention, max: 55, color: '#4CAF50' }
        ];
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const barWidth = 50;
        const barSpacing = 15;
        const chartHeight = 300;
        const startX = 50;
        const startY = 350;
        
        // 绘制坐标轴
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + systems.length * (barWidth + barSpacing), startY);
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX, startY - chartHeight);
        ctx.stroke();
        
        // 绘制柱状图
        systems.forEach((system, index) => {
            const x = startX + index * (barWidth + barSpacing) + barSpacing;
            const normalizedHeight = (system.score / system.max) * chartHeight;
            const y = startY - normalizedHeight;
            
            // 绘制柱子
            ctx.fillStyle = system.color;
            ctx.fillRect(x, y, barWidth, normalizedHeight);
            
            // 绘制数值
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(system.score.toString(), x + barWidth / 2, y - 5);
            
            // 绘制标签
            ctx.save();
            ctx.translate(x + barWidth / 2, startY + 15);
            ctx.rotate(-Math.PI / 4);
            ctx.textAlign = 'right';
            ctx.fillText(system.name, 0, 0);
            ctx.restore();
        });
    }
}

// 初始化测试
document.addEventListener('DOMContentLoaded', () => {
    new SensoryProcessingTest();
});