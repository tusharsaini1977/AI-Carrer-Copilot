import { KnowledgeSource } from "./types";

export const careerKnowledgeBase: KnowledgeSource[] = [
  {
    title: "Google Cloud Professional Cloud Architect Certification Guide",
    category: "Cloud Engineer",
    content: "The Google Cloud Professional Cloud Architect certification validates your ability to design, develop, and manage robust, secure, scalable, highly available, and dynamic solutions. Key topics include Google Compute Engine, App Engine, Kubernetes Engine (GKE), Cloud Storage, BigQuery, IAM (Identity and Access Management), VPC networking, load balancing, and cloud security architecture. Recommended prep: Coursera Google Cloud Architecture Path, Qwiklabs walkthroughs.",
    url: "https://cloud.google.com/learn/certification/cloud-architect"
  },
  {
    title: "Google Cloud Professional Machine Learning Engineer Certification Guide",
    category: "Machine Learning Engineer",
    content: "The Google Cloud Professional Machine Learning Engineer design, builds, and productionalizes ML models. Key exam concepts include ML pipelines (Vertex AI, Kubeflow, TFX), data preprocessing (Dataflow, Dataproc, BigQuery), model engineering, tuning (Hyperparameters), serving models (endpoints, batch predictions), and monitoring bias or drift. Recommended prep: Vertex AI documentation, Google ML Crash Course, Coursera GCP ML Engineering Path.",
    url: "https://cloud.google.com/learn/certification/machine-learning-engineer"
  },
  {
    title: "AI Engineer: Production Roadmap & Tooling",
    category: "AI Engineer",
    content: "An AI Engineer focuses on integrating pre-trained foundation models (LLMs, Diffusion Models) into scalable applications. Key skill sets cover: API integration (Google Gemini via `@google/genai` SDK, OpenAI, Anthropic), orchestration frameworks (LangChain, LlamaIndex), agent workflows with function calling, structured Outputs, semantic indexing using vector databases (ChromaDB, Pinecone, FAISS), streaming responses, and deployment on Docker/Cloud Run. Transitioning requires shifting from model training to model prompt tuning and API composition.",
    url: "https://roadmap.sh/ai"
  },
  {
    title: "AWS Certified Solutions Architect – Associate",
    category: "Cloud Engineer",
    content: "This certification validates comprehensive expertise in AWS core services, covering compute (EC2, ECS, Lambda), storage (S3, EBS, EFS), relational and NoSQL databases (RDS, DynamoDB), IAM policies, VPC networking subnets, security groups, route tables, and disaster recovery strategies. Ideal for Cloud Developers and Operations professionals designing microservices architectures.",
    url: "https://aws.amazon.com/certification/certified-solutions-architect-associate/"
  },
  {
    title: "AWS Certified Machine Learning – Specialty",
    category: "Machine Learning Engineer",
    content: "Examines a candidate's ability to design, implement, deploy, and maintain ML solutions on AWS. Topics include SageMaker pipelines, data preparation with Glue and Athena, feature engineering, choice of built-in algorithms (XGBoost, Linear Learner), model training, containerization, and cost-optimized hosting.",
    url: "https://aws.amazon.com/certification/certified-machine-learning-specialty/"
  },
  {
    title: "Data Scientist Pathway & Core Mathematics",
    category: "Data Scientist",
    content: "Data Science requires a deep foundation in linear algebra, statistics (hypothesis testing, regressions, bayesian methods), probability distributions, and multivariate calculus. Core tools: Python (Pandas, NumPy, Scikit-Learn, SciPy), SQL for complex aggregations, data visualization libraries (D3.js, Matplotlib, Seaborn, Tableau), and predictive modeling techniques (decision trees, ensemble models like Random Forest, XGBoost). Focus on extracting business insights from raw data pools.",
    url: "https://roadmap.sh/data-science"
  },
  {
    title: "Prompt Engineer: System Instructions & Meta-Prompts",
    category: "Prompt Engineer",
    content: "Prompt Engineering is the science of optimizing texts to communicate effectively with large language models. Core techniques include: Few-Shot prompting, Chain of Thought (CoT), Tree of Thoughts, ReAct (Reasoning and Acting) agents, structured input schema definitions (JSON responses), system instructions constraints, and safety guidelines. Tools like Promptfoo, LangSmith, or Vertex AI Prompt Management are utilized to version and evaluate prompt templates for consistency.",
    url: "https://github.com/dair-ai/Prompt-Engineering-Guide"
  },
  {
    title: "Cybersecurity Analyst: CompTIA Security+ Guide",
    category: "Cybersecurity Analyst",
    content: "The CompTIA Security+ certification establishes the core knowledge required for any cybersecurity role and provides a springboard into intermediate-level cybersecurity jobs. Key concepts include: threat intelligence, vulnerability scanning, network defense architectures, cryptography principles, zero-trust network design, penetration testing frameworks, and incident response procedures. Essential commands to master: nmap, wireshark, tcpdump, metasploit.",
    url: "https://www.comptia.org/certifications/security"
  },
  {
    title: "Certified Information Systems Security Professional (CISSP)",
    category: "Cybersecurity Analyst",
    content: "CISSP is an elite security qualification verifying advanced engineering and management capability. Domains include security risk management, asset security, security architecture and engineering, communication and network security, identity and access management (IAM), security assessment and auditing, security operations, and software development security.",
    url: "https://www.isc2.org/Certifications/CISSP"
  },
  {
    title: "Gemini API Orchestration & Advanced Agentic Workflows",
    category: "AI Engineer",
    content: "Modern agentic systems rely on feeding tools (such as native search or specific custom API functions) to Gemini. The `@google/genai` SDK allows defining standard JSON maps in `tools`. When Gemini generates content, it determines if a tool needs calling and returns a structured call block. The application executes this block and sends the response back to continue generation. This enables fully autonomous research, dynamic mathematical calculation, and real-time environment interaction.",
    url: "https://ai.google.dev/gemini-api/docs"
  },
  {
    title: "Machine Learning (ML) Engineer: Core Concepts & Deep Learning",
    category: "Machine Learning Engineer",
    content: "ML Engineers bridge software development with statistical science. They design custom models and manage training regimes. Core requirements: Neural Network architectures (CNNs, RNNs, Transformers), deep learning frameworks (PyTorch, TensorFlow), optimization algorithms (Adam, SGD, learning rate schedulers), tuning batch sizes, convolutional layers, and self-attention mechanisms. Emphasis is placed on engineering model scalability and execution runtime.",
    url: "https://roadmap.sh/mlops"
  },
  {
    title: "AWS Certified Data Engineer – Associate",
    category: "Data Scientist",
    content: "Focuses on AWS services used for data collection, transformation, queuing, and warehouse loading. Core systems: AWS Glue ETL pipelines, Amazon Athena query engines, Kinesis Streams for real-time telemetry, Redshift data warehousing, EMR Spark/Hadoop clusters, and DynamoDB storage engines. Validates building resilient data collection pipelines.",
    url: "https://aws.amazon.com/certification/certified-data-engineer-associate/"
  },
  {
    title: "Prompt Design: Output Formats & Grounding",
    category: "Prompt Engineer",
    content: "Advanced prompts restrict LLM variance by enforcing formal formats. Enforcing JSON output using specific JSON schemas (like Type.OBJECT with predefined keys in `@google/genai` API) prevents parsing crashes. Furthermore, prompt engineering incorporates Grounding - providing external document text (RAG context) inside the prompt template to force the model to quote facts rather than hallucinate numbers.",
    url: "https://cloud.google.com/vertex-ai/docs/generative-ai/text/text-prompts"
  }
];
