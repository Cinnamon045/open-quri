// AI-written samples, not course materials or checked by native speakers. A null question means the text in the mock question itself.
export type QuizTranslationRows = Record<string, [question: string | null, explanation: string]>

export const quizTranslations = {
  transformerParallel: {
    ja: [null, 'Transformerは各トークンを並列に処理できます。'],
    en: [null, 'Transformers can process tokens in parallel.'],
    es: [
      'A diferencia de las RNN, la arquitectura Transformer permite el cálculo en paralelo.',
      'Los Transformers pueden procesar los tokens en paralelo.',
    ],
    fr: [
      "Contrairement aux RNN, l'architecture Transformer permet le calcul en parallèle.",
      'Les Transformers peuvent traiter les tokens en parallèle.',
    ],
    ar: [
      'على عكس شبكات RNN، تسمح بنية Transformer بالحوسبة المتوازية.',
      'يمكن لنماذج Transformer معالجة الرموز (tokens) على التوازي.',
    ],
    hi: [
      'RNN के विपरीत, Transformer आर्किटेक्चर समानांतर गणना की अनुमति देता है।',
      'Transformer टोकनों को समानांतर रूप से संसाधित कर सकता है।',
    ],
    zh: ['与 RNN 不同，Transformer 架构可以进行并行计算。', 'Transformer 可以并行处理各个 token。'],
    ko: [
      'RNN과 달리 Transformer 아키텍처는 병렬 계산이 가능하다.',
      'Transformer는 토큰을 병렬로 처리할 수 있습니다.',
    ],
    pt: [
      'Ao contrário das RNNs, a arquitetura Transformer permite computação paralela.',
      'Os Transformers conseguem processar os tokens em paralelo.',
    ],
    de: [
      'Im Gegensatz zu RNNs ermöglicht die Transformer-Architektur parallele Berechnungen.',
      'Transformer können Tokens parallel verarbeiten.',
    ],
  },
  gptEncoderOnly: {
    ja: [null, 'GPTはdecoder-only構成を採用しています。'],
    en: [null, 'GPT uses a decoder-only architecture.'],
    es: [
      'La serie GPT adopta un Transformer de solo codificador (encoder-only).',
      'GPT utiliza una arquitectura de solo decodificador (decoder-only).',
    ],
    fr: [
      'La série GPT adopte un Transformer de type encoder-only (encodeur seul).',
      'GPT utilise une architecture decoder-only (décodeur seul).',
    ],
    ar: [
      'تعتمد سلسلة GPT على Transformer مكوّن من المشفّر فقط (encoder-only).',
      'يستخدم GPT بنية مكوّنة من مفكّك التشفير فقط (decoder-only).',
    ],
    hi: [
      'GPT श्रृंखला केवल एनकोडर वाले (encoder-only) Transformer का उपयोग करती है।',
      'GPT केवल डिकोडर वाले (decoder-only) आर्किटेक्चर का उपयोग करता है।',
    ],
    zh: [
      'GPT 系列采用仅编码器（encoder-only）的 Transformer。',
      'GPT 采用仅解码器（decoder-only）架构。',
    ],
    ko: [
      'GPT 시리즈는 인코더 전용(encoder-only) Transformer를 채택하고 있다.',
      'GPT는 디코더 전용(decoder-only) 구조를 사용합니다.',
    ],
    pt: [
      'A série GPT adota um Transformer somente com codificador (encoder-only).',
      'O GPT usa uma arquitetura somente com decodificador (decoder-only).',
    ],
    de: [
      'Die GPT-Reihe verwendet einen reinen Encoder-Transformer (encoder-only).',
      'GPT verwendet eine reine Decoder-Architektur (decoder-only).',
    ],
  },
  selfAttention: {
    ja: [
      null,
      'Self-Attentionは、各トークンが他のトークンをどの程度参照するかを重みとして計算します。',
    ],
    en: [null, 'Self-attention computes weights for how much each token refers to the others.'],
    es: [
      'En la autoatención (self-attention), cada token de la secuencia de entrada calcula su relevancia con todos los demás tokens.',
      'La autoatención calcula pesos que indican cuánto se fija cada token en los demás.',
    ],
    fr: [
      "Dans l'auto-attention (self-attention), chaque token de la séquence d'entrée calcule sa pertinence avec tous les autres tokens.",
      "L'auto-attention calcule des poids indiquant à quel point chaque token se réfère aux autres.",
    ],
    ar: [
      'في الانتباه الذاتي (self-attention)، يحسب كل رمز في تسلسل الإدخال مدى صلته بجميع الرموز الأخرى.',
      'يحسب الانتباه الذاتي أوزانًا تحدد مدى رجوع كل رمز إلى الرموز الأخرى.',
    ],
    hi: [
      'सेल्फ-अटेंशन (self-attention) में इनपुट अनुक्रम का प्रत्येक टोकन अन्य सभी टोकनों के साथ अपनी प्रासंगिकता की गणना करता है।',
      'सेल्फ-अटेंशन यह दर्शाने वाले भार की गणना करता है कि प्रत्येक टोकन अन्य टोकनों को कितना देखता है।',
    ],
    zh: [
      '在自注意力（self-attention）中，输入序列里的每个 token 都会计算与其他所有 token 的相关性。',
      '自注意力会计算权重，表示每个 token 对其他 token 的参考程度。',
    ],
    ko: [
      '셀프 어텐션(self-attention)에서는 입력 시퀀스의 각 토큰이 다른 모든 토큰과의 관련성을 계산한다.',
      '셀프 어텐션은 각 토큰이 다른 토큰을 얼마나 참조하는지를 가중치로 계산합니다.',
    ],
    pt: [
      'Na autoatenção (self-attention), cada token da sequência de entrada calcula sua relevância em relação a todos os outros tokens.',
      'A autoatenção calcula pesos que indicam o quanto cada token se refere aos demais.',
    ],
    de: [
      'Bei Self-Attention berechnet jedes Token der Eingabesequenz seine Relevanz zu allen anderen Tokens.',
      'Self-Attention berechnet Gewichte dafür, wie stark sich jedes Token auf die anderen bezieht.',
    ],
  },
  bertDirection: {
    ja: [null, 'BERTは前後両方の文脈を同時に使う双方向モデルです。'],
    en: [null, 'BERT is bidirectional: it uses the context on both sides at the same time.'],
    es: [
      'BERT procesa los tokens en una sola dirección, de izquierda a derecha.',
      'BERT es bidireccional: usa a la vez el contexto de ambos lados.',
    ],
    fr: [
      'BERT traite les tokens dans un seul sens, de gauche à droite.',
      'BERT est bidirectionnel : il utilise en même temps le contexte des deux côtés.',
    ],
    ar: [
      'يعالج BERT الرموز في اتجاه واحد من اليسار إلى اليمين.',
      'نموذج BERT ثنائي الاتجاه: يستخدم السياق من الجانبين في الوقت نفسه.',
    ],
    hi: [
      'BERT टोकनों को केवल एक दिशा में, बाएँ से दाएँ, संसाधित करता है।',
      'BERT द्विदिशात्मक है: यह दोनों ओर के संदर्भ का एक साथ उपयोग करता है।',
    ],
    zh: ['BERT 是从左到右单向处理 token 的模型。', 'BERT 是双向模型，会同时利用前后两侧的上下文。'],
    ko: [
      'BERT는 토큰을 왼쪽에서 오른쪽으로 한 방향으로만 처리하는 모델이다.',
      'BERT는 앞뒤 문맥을 동시에 사용하는 양방향 모델입니다.',
    ],
    pt: [
      'O BERT processa os tokens em uma única direção, da esquerda para a direita.',
      'O BERT é bidirecional: usa ao mesmo tempo o contexto dos dois lados.',
    ],
    de: [
      'BERT verarbeitet Tokens nur in eine Richtung, von links nach rechts.',
      'BERT ist bidirektional: Es nutzt gleichzeitig den Kontext auf beiden Seiten.',
    ],
  },
  fineTuning: {
    ja: [null, '事前学習で得た重みから始め、目的のタスクのデータで追加の学習をします。'],
    en: [
      'Fine-tuning uses the weights of a pre-trained model as initial values.',
      'Training starts from the pre-trained weights and continues on data for the target task.',
    ],
    es: [
      'El ajuste fino (fine-tuning) usa los pesos de un modelo preentrenado como valores iniciales.',
      'El entrenamiento parte de los pesos preentrenados y continúa con datos de la tarea objetivo.',
    ],
    fr: [
      "L'ajustement fin (fine-tuning) utilise les poids d'un modèle préentraîné comme valeurs initiales.",
      "L'entraînement part des poids préentraînés et se poursuit sur les données de la tâche visée.",
    ],
    ar: [
      'يستخدم الضبط الدقيق (fine-tuning) أوزان نموذج مدرَّب مسبقًا كقيم ابتدائية.',
      'يبدأ التدريب من الأوزان المدرَّبة مسبقًا ويستمر على بيانات المهمة المستهدفة.',
    ],
    hi: [
      'फ़ाइन-ट्यूनिंग (fine-tuning) में पहले से प्रशिक्षित मॉडल के वेट को प्रारंभिक मान के रूप में उपयोग किया जाता है।',
      'प्रशिक्षण पहले से सीखे गए वेट से शुरू होता है और लक्षित कार्य के डेटा पर आगे बढ़ता है।',
    ],
    zh: [
      '微调（fine-tuning）使用预训练模型的权重作为初始值。',
      '训练从预训练权重开始，并用目标任务的数据继续进行。',
    ],
    ko: [
      '파인튜닝(fine-tuning)에서는 사전 학습된 모델의 가중치를 초깃값으로 사용한다.',
      '사전 학습된 가중치에서 시작해 목표 작업의 데이터로 추가 학습합니다.',
    ],
    pt: [
      'O ajuste fino (fine-tuning) usa os pesos de um modelo pré-treinado como valores iniciais.',
      'O treinamento parte dos pesos pré-treinados e continua com dados da tarefa desejada.',
    ],
    de: [
      'Beim Fine-Tuning werden die Gewichte eines vortrainierten Modells als Anfangswerte verwendet.',
      'Das Training beginnt mit den vortrainierten Gewichten und wird mit Daten der Zielaufgabe fortgesetzt.',
    ],
  },
  rlhf: {
    ja: [null, '人間の評価から報酬モデルを学習し、それを使ってLLMの出力を調整します。'],
    en: [null, 'A reward model is trained on human judgments and then used to adjust the LLM.'],
    es: [
      'RLHF (aprendizaje por refuerzo con retroalimentación humana) se usa para alinear las salidas de los LLM con las preferencias humanas.',
      'Se entrena un modelo de recompensa con valoraciones humanas y luego se usa para ajustar el LLM.',
    ],
    fr: [
      'Le RLHF (apprentissage par renforcement à partir de retours humains) sert à aligner les sorties des LLM sur les préférences humaines.',
      'Un modèle de récompense est entraîné sur des jugements humains, puis utilisé pour ajuster le LLM.',
    ],
    ar: [
      'يُستخدم RLHF (التعلم المعزز من الملاحظات البشرية) لمواءمة مخرجات LLM مع التفضيلات البشرية.',
      'يُدرَّب نموذج مكافأة على تقييمات بشرية ثم يُستخدم لضبط LLM.',
    ],
    hi: [
      'RLHF (मानव प्रतिक्रिया से सुदृढीकरण अधिगम) का उपयोग LLM के आउटपुट को मानवीय पसंद के अनुरूप बनाने के लिए किया जाता है।',
      'मानवीय मूल्यांकन से एक रिवॉर्ड मॉडल प्रशिक्षित किया जाता है और फिर उससे LLM को समायोजित किया जाता है।',
    ],
    zh: [
      'RLHF（基于人类反馈的强化学习）用于使 LLM 的输出符合人类偏好。',
      '先用人类评价训练奖励模型，再用它来调整 LLM。',
    ],
    ko: [
      'RLHF(인간 피드백 기반 강화 학습)는 LLM의 출력을 인간의 선호에 맞추기 위해 사용된다.',
      '사람의 평가로 보상 모델을 학습한 뒤, 이를 이용해 LLM을 조정합니다.',
    ],
    pt: [
      'O RLHF (aprendizado por reforço com feedback humano) é usado para alinhar as saídas dos LLMs às preferências humanas.',
      'Um modelo de recompensa é treinado com avaliações humanas e depois usado para ajustar o LLM.',
    ],
    de: [
      'RLHF (bestärkendes Lernen durch menschliches Feedback) wird eingesetzt, um LLM-Ausgaben an menschliche Präferenzen anzupassen.',
      'Ein Belohnungsmodell wird mit menschlichen Bewertungen trainiert und dann zur Anpassung des LLM verwendet.',
    ],
  },
  rag: {
    ja: [null, 'RAGは外部の知識ベースを検索し、その結果をもとに回答を生成します。'],
    en: [
      null,
      'RAG searches an external knowledge base and generates the answer from what it finds.',
    ],
    es: [
      'RAG (generación aumentada por recuperación) genera respuestas sin consultar una base de conocimiento externa.',
      'RAG busca en una base de conocimiento externa y genera la respuesta a partir de lo que encuentra.',
    ],
    fr: [
      'Le RAG (génération augmentée par récupération) génère des réponses sans consulter de base de connaissances externe.',
      "Le RAG interroge une base de connaissances externe et génère la réponse à partir de ce qu'il trouve.",
    ],
    ar: [
      'يولّد RAG (التوليد المعزز بالاسترجاع) الإجابات دون الرجوع إلى قاعدة معرفة خارجية.',
      'يبحث RAG في قاعدة معرفة خارجية ثم يولّد الإجابة بناءً على ما يجده.',
    ],
    hi: [
      'RAG (पुनर्प्राप्ति-संवर्धित जनरेशन) बाहरी ज्ञान आधार का संदर्भ लिए बिना उत्तर बनाता है।',
      'RAG बाहरी ज्ञान आधार में खोज करता है और मिली जानकारी के आधार पर उत्तर बनाता है।',
    ],
    zh: [
      'RAG（检索增强生成）是一种不参考外部知识库就生成回答的方法。',
      'RAG 会检索外部知识库，并根据检索结果生成回答。',
    ],
    ko: [
      'RAG(검색 증강 생성)는 외부 지식 베이스를 참조하지 않고 답변을 생성하는 기법이다.',
      'RAG는 외부 지식 베이스를 검색하고 그 결과를 바탕으로 답변을 생성합니다.',
    ],
    pt: [
      'O RAG (geração aumentada por recuperação) gera respostas sem consultar uma base de conhecimento externa.',
      'O RAG pesquisa uma base de conhecimento externa e gera a resposta com base no que encontra.',
    ],
    de: [
      'RAG (Retrieval-Augmented Generation) erzeugt Antworten, ohne auf eine externe Wissensbasis zurückzugreifen.',
      'RAG durchsucht eine externe Wissensbasis und erzeugt die Antwort aus den Treffern.',
    ],
  },
  bpe: {
    ja: [null, 'BPEは頻出する文字の組を順に結合し、サブワードの語彙を作ります。'],
    en: [null, 'BPE repeatedly merges frequent pairs of symbols to build a subword vocabulary.'],
    es: [
      'BPE (codificación por pares de bytes) divide el texto en tokens a nivel de subpalabras.',
      'BPE fusiona repetidamente los pares de símbolos frecuentes para crear un vocabulario de subpalabras.',
    ],
    fr: [
      "Le BPE (encodage par paires d'octets) découpe le texte en tokens au niveau des sous-mots.",
      'Le BPE fusionne de façon répétée les paires de symboles fréquentes pour créer un vocabulaire de sous-mots.',
    ],
    ar: [
      'يقسّم BPE (ترميز أزواج البايتات) النص إلى رموز على مستوى أجزاء الكلمات.',
      'يدمج BPE أزواج الرموز المتكررة مرارًا لبناء مفردات من أجزاء الكلمات.',
    ],
    hi: [
      'BPE (बाइट पेयर एन्कोडिंग) पाठ को सबवर्ड स्तर पर टोकनों में बाँटता है।',
      'BPE बार-बार आने वाले प्रतीक-युग्मों को जोड़कर सबवर्ड शब्दावली बनाता है।',
    ],
    zh: [
      'BPE（字节对编码）是以子词为单位对文本进行分词的方法。',
      'BPE 会反复合并高频符号对，从而构建子词词表。',
    ],
    ko: [
      'BPE(바이트 페어 인코딩)는 텍스트를 서브워드 단위로 토큰화하는 기법이다.',
      'BPE는 자주 나오는 기호 쌍을 반복해서 합쳐 서브워드 어휘를 만듭니다.',
    ],
    pt: [
      'O BPE (codificação por pares de bytes) divide o texto em tokens no nível de subpalavras.',
      'O BPE une repetidamente os pares de símbolos frequentes para criar um vocabulário de subpalavras.',
    ],
    de: [
      'BPE (Byte-Pair-Encoding) zerlegt Text auf Teilwortebene in Tokens.',
      'BPE verschmilzt wiederholt häufige Symbolpaare und baut so ein Teilwort-Vokabular auf.',
    ],
  },
  chainOfThought: {
    ja: [null, '途中の推論の手順を書かせることで、複数の段階が必要な問題に答えやすくなります。'],
    en: [null, 'Writing out intermediate steps helps with problems that need several steps.'],
    es: [
      'La técnica de cadena de pensamiento (Chain-of-Thought, CoT) anima al LLM a razonar paso a paso.',
      'Escribir los pasos intermedios ayuda en los problemas que requieren varias etapas.',
    ],
    fr: [
      'Le prompting par chaîne de pensée (Chain-of-Thought, CoT) incite le LLM à raisonner étape par étape.',
      'Écrire les étapes intermédiaires aide à résoudre les problèmes en plusieurs étapes.',
    ],
    ar: [
      'يشجّع أسلوب سلسلة التفكير (Chain-of-Thought، CoT) نموذج LLM على الاستدلال خطوة بخطوة.',
      'تساعد كتابة الخطوات الوسيطة في حل المسائل التي تتطلب عدة مراحل.',
    ],
    hi: [
      'चेन-ऑफ़-थॉट (Chain-of-Thought, CoT) प्रॉम्प्टिंग LLM को चरण-दर-चरण तर्क करने के लिए प्रेरित करती है।',
      'बीच के चरण लिखने से कई चरणों वाली समस्याओं को हल करने में मदद मिलती है।',
    ],
    zh: [
      '思维链（Chain-of-Thought，CoT）提示是引导 LLM 逐步推理的技巧。',
      '写出中间步骤有助于解决需要多个步骤的问题。',
    ],
    ko: [
      '생각의 사슬(Chain-of-Thought, CoT) 프롬프팅은 LLM이 단계적으로 추론하도록 유도하는 기법이다.',
      '중간 추론 과정을 쓰게 하면 여러 단계가 필요한 문제를 푸는 데 도움이 됩니다.',
    ],
    pt: [
      'O prompting de cadeia de pensamento (Chain-of-Thought, CoT) incentiva o LLM a raciocinar passo a passo.',
      'Escrever as etapas intermediárias ajuda em problemas que exigem vários passos.',
    ],
    de: [
      'Chain-of-Thought-Prompting (CoT) regt ein LLM dazu an, Schritt für Schritt zu schlussfolgern.',
      'Das Ausschreiben der Zwischenschritte hilft bei Aufgaben, die mehrere Schritte erfordern.',
    ],
  },
  positionalEncoding: {
    ja: [
      '位置エンコーディング（Positional Encoding）は、トークンの並び順の情報をTransformerモデルに与える。',
      'Self-Attentionだけではトークンの順序を区別できないため、位置の情報を加えます。',
    ],
    en: [
      null,
      'Self-attention alone cannot tell the order of tokens, so position information is added.',
    ],
    es: [
      'La codificación posicional (positional encoding) da al modelo Transformer información sobre la posición de los tokens en la secuencia.',
      'La autoatención por sí sola no distingue el orden de los tokens, por eso se añade la posición.',
    ],
    fr: [
      "L'encodage positionnel (positional encoding) fournit au modèle Transformer des informations sur la position des tokens dans la séquence.",
      "L'auto-attention seule ne distingue pas l'ordre des tokens ; on ajoute donc leur position.",
    ],
    ar: [
      'يزوّد الترميز الموضعي (positional encoding) نموذج Transformer بمعلومات عن موضع الرموز في التسلسل.',
      'لا يستطيع الانتباه الذاتي وحده تمييز ترتيب الرموز، لذلك تُضاف معلومات الموضع.',
    ],
    hi: [
      'पोज़िशनल एन्कोडिंग (positional encoding) Transformer मॉडल को अनुक्रम में टोकनों की स्थिति की जानकारी देती है।',
      'केवल सेल्फ-अटेंशन टोकनों का क्रम नहीं पहचान सकता, इसलिए स्थिति की जानकारी जोड़ी जाती है।',
    ],
    zh: [
      '位置编码（positional encoding）为 Transformer 模型提供 token 在序列中的位置信息。',
      '仅靠自注意力无法区分 token 的顺序，因此需要加入位置信息。',
    ],
    ko: [
      '위치 인코딩(positional encoding)은 Transformer 모델에 토큰의 순서 정보를 제공한다.',
      '셀프 어텐션만으로는 토큰의 순서를 구별할 수 없으므로 위치 정보를 더합니다.',
    ],
    pt: [
      'A codificação posicional (positional encoding) fornece ao modelo Transformer informações sobre a posição dos tokens na sequência.',
      'A autoatenção sozinha não distingue a ordem dos tokens, por isso a posição é adicionada.',
    ],
    de: [
      'Positionscodierung (positional encoding) liefert dem Transformer-Modell Informationen über die Position der Tokens in der Sequenz.',
      'Self-Attention allein kann die Reihenfolge der Tokens nicht erkennen, daher wird die Position ergänzt.',
    ],
  },
  lora: {
    ja: [
      null,
      '元の重みを固定し、小さな低ランク行列だけを学習するため、必要なメモリが少なくて済みます。',
    ],
    en: [
      null,
      'The original weights stay fixed and only small low-rank matrices are trained, which saves memory.',
    ],
    es: [
      'LoRA (Low-Rank Adaptation) hace eficiente el ajuste fino al añadir y actualizar un pequeño número de parámetros en lugar de todo el modelo.',
      'Los pesos originales quedan fijos y solo se entrenan pequeñas matrices de bajo rango, lo que ahorra memoria.',
    ],
    fr: [
      "LoRA (Low-Rank Adaptation) rend l'ajustement fin efficace en ajoutant et en mettant à jour un petit nombre de paramètres au lieu du modèle entier.",
      "Les poids d'origine restent fixes et seules de petites matrices de rang faible sont entraînées, ce qui économise la mémoire.",
    ],
    ar: [
      'يجعل LoRA (Low-Rank Adaptation) الضبط الدقيق فعّالًا بإضافة وتحديث عدد صغير من المعاملات بدلًا من النموذج بأكمله.',
      'تبقى الأوزان الأصلية ثابتة وتُدرَّب مصفوفات صغيرة منخفضة الرتبة فقط، مما يوفر الذاكرة.',
    ],
    hi: [
      'LoRA (Low-Rank Adaptation) पूरे मॉडल के बजाय थोड़े से पैरामीटर जोड़कर और अपडेट करके फ़ाइन-ट्यूनिंग को कुशल बनाता है।',
      'मूल वेट स्थिर रहते हैं और केवल छोटे लो-रैंक मैट्रिक्स प्रशिक्षित होते हैं, जिससे मेमोरी बचती है।',
    ],
    zh: [
      'LoRA（Low-Rank Adaptation）通过添加并更新少量参数而不是整个模型，来提高微调的效率。',
      '原有权重保持不变，只训练小型低秩矩阵，因此节省内存。',
    ],
    ko: [
      'LoRA(Low-Rank Adaptation)는 모델 전체가 아니라 소수의 파라미터를 추가하고 업데이트하여 파인튜닝을 효율화하는 기법이다.',
      '원래 가중치는 고정하고 작은 저랭크 행렬만 학습하므로 메모리가 절약됩니다.',
    ],
    pt: [
      'O LoRA (Low-Rank Adaptation) torna o ajuste fino eficiente ao adicionar e atualizar um pequeno número de parâmetros em vez do modelo inteiro.',
      'Os pesos originais ficam fixos e apenas pequenas matrizes de baixo posto são treinadas, o que economiza memória.',
    ],
    de: [
      'LoRA (Low-Rank Adaptation) macht Fine-Tuning effizient, indem statt des gesamten Modells nur wenige Parameter hinzugefügt und aktualisiert werden.',
      'Die ursprünglichen Gewichte bleiben fest und nur kleine Matrizen mit niedrigem Rang werden trainiert, was Speicher spart.',
    ],
  },
  hallucination: {
    ja: [null, 'もっともらしい文でも事実とは限らないため、出典を確かめることが大切です。'],
    en: [null, 'A fluent answer is not always true, so it is important to check the source.'],
    es: [
      'La alucinación se refiere a que un LLM genera con seguridad información que es incorrecta.',
      'Una respuesta fluida no siempre es cierta, por eso es importante comprobar la fuente.',
    ],
    fr: [
      "L'hallucination désigne le fait qu'un LLM génère avec assurance des informations factuellement incorrectes.",
      "Une réponse fluide n'est pas toujours vraie ; il est donc important de vérifier la source.",
    ],
    ar: [
      'تشير الهلوسة إلى توليد LLM معلومات غير صحيحة بثقة.',
      'الإجابة السلسة ليست صحيحة دائمًا، لذلك من المهم التحقق من المصدر.',
    ],
    hi: [
      'हैलुसिनेशन (hallucination) का अर्थ है कि LLM आत्मविश्वास के साथ तथ्यात्मक रूप से गलत जानकारी बनाता है।',
      'सहज लगने वाला उत्तर हमेशा सही नहीं होता, इसलिए स्रोत जाँचना ज़रूरी है।',
    ],
    zh: [
      '幻觉（hallucination）是指 LLM 自信地生成与事实不符的信息的现象。',
      '流畅的回答不一定正确，因此核实来源很重要。',
    ],
    ko: [
      '환각(hallucination)은 LLM이 사실과 다른 정보를 자신 있게 생성하는 현상을 가리킨다.',
      '자연스러운 답변이 항상 사실은 아니므로 출처를 확인하는 것이 중요합니다.',
    ],
    pt: [
      'Alucinação refere-se a um LLM gerar com confiança informações factualmente incorretas.',
      'Uma resposta fluente nem sempre é verdadeira, por isso é importante verificar a fonte.',
    ],
    de: [
      'Halluzination bezeichnet das Phänomen, dass ein LLM selbstsicher sachlich falsche Informationen erzeugt.',
      'Eine flüssige Antwort ist nicht immer wahr, daher ist es wichtig, die Quelle zu prüfen.',
    ],
  },
  fewShot: {
    ja: [null, 'モデルを再学習せずに、プロンプト内の例から求める形式や作業を伝えます。'],
    en: [null, 'The examples in the prompt show the task and format without retraining the model.'],
    es: [
      'El prompting few-shot explica una tarea dando al modelo un pequeño número de ejemplos.',
      'Los ejemplos del prompt muestran la tarea y el formato sin volver a entrenar el modelo.',
    ],
    fr: [
      "Le prompting few-shot explique une tâche en donnant au modèle un petit nombre d'exemples.",
      'Les exemples du prompt montrent la tâche et le format sans réentraîner le modèle.',
    ],
    ar: [
      'يشرح أسلوب few-shot المهمة بإعطاء النموذج عددًا قليلًا من الأمثلة.',
      'توضح الأمثلة في الموجّه المهمة والتنسيق دون إعادة تدريب النموذج.',
    ],
    hi: [
      'फ़्यू-शॉट (few-shot) प्रॉम्प्टिंग मॉडल को थोड़े से उदाहरण देकर कार्य समझाती है।',
      'प्रॉम्प्ट के उदाहरण मॉडल को दोबारा प्रशिक्षित किए बिना कार्य और प्रारूप दिखाते हैं।',
    ],
    zh: [
      '少样本（few-shot）提示通过给模型少量示例来说明任务。',
      '提示中的示例无需重新训练模型即可说明任务和格式。',
    ],
    ko: [
      '퓨샷(few-shot) 프롬프팅은 모델에 소수의 예시를 제공하여 작업을 설명한다.',
      '프롬프트의 예시는 모델을 다시 학습시키지 않고도 작업과 형식을 보여 줍니다.',
    ],
    pt: [
      'O prompting few-shot explica uma tarefa dando ao modelo um pequeno número de exemplos.',
      'Os exemplos no prompt mostram a tarefa e o formato sem treinar o modelo novamente.',
    ],
    de: [
      'Few-Shot-Prompting erklärt eine Aufgabe, indem dem Modell einige wenige Beispiele gegeben werden.',
      'Die Beispiele im Prompt zeigen Aufgabe und Format, ohne das Modell neu zu trainieren.',
    ],
  },
} satisfies Record<string, QuizTranslationRows>
