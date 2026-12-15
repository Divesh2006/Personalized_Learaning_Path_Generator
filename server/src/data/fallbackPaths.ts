import type { LearningPath } from "../schemas/index.js";

export const FULL_STACK_WEB_DEV_PATH: LearningPath = {
  pathId: "11111111-1111-4111-8111-111111111101",
  topic: "Full-Stack Web Dev",
  level: "beginner",
  goal: "Build, validate, and deploy a modern full-stack TypeScript web application.",
  weeklyHours: 10,
  iconKey: "typescript",
  category: "framework",
  nodes: [
    {
      id: "fs-1",
      title: "Semantic HTML & Document Structure",
      description:
        "Master semantic landmarks, forms, metadata, and accessible document outlines that anchor every web interface.",
      prerequisites: [],
      estimatedHours: 3,
      status: "available",
      isRemedial: false,
      iconKey: "html5",
      category: "language",
      resources: [
        {
          title: "MDN Web Docs: HTML Foundations",
          url: "https://developer.mozilla.org/en-US/docs/Web/HTML",
          type: "docs",
        },
        {
          title: "web.dev: Learn HTML",
          url: "https://web.dev/learn/html",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "Which HTML element represents the primary unique content of a document?",
          options: ["<section>", "<main>", "<div id='content'>", "<article>"],
          correctIndex: 1,
        },
        {
          question: "Why should interactive controls use native <button> elements instead of clickable <div> tags?",
          options: [
            "Native buttons include built-in keyboard focus, Enter/Space activation, and ARIA role semantics",
            "<div> tags cannot trigger click events in modern browsers",
            "<button> elements automatically encrypt form payloads",
          ],
          correctIndex: 0,
        },
        {
          question: "How is a <label> element explicitly associated with an <input> element?",
          options: [
            "By matching the label's name attribute to the input's class",
            "By matching the label's for attribute to the input's id",
            "By placing both elements anywhere inside the same <body>",
          ],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "fs-2",
      title: "JavaScript Core & Async Execution",
      description:
        "Understand closures, lexical scope, array transforms, Promises, async/await, and the browser event loop.",
      prerequisites: [],
      estimatedHours: 5,
      status: "available",
      isRemedial: false,
      iconKey: "javascript",
      category: "language",
      resources: [
        {
          title: "MDN Web Docs: JavaScript Guide",
          url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
          type: "docs",
        },
        {
          title: "freeCodeCamp: JavaScript Algorithms and Data Structures",
          url: "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/",
          type: "interactive",
        },
      ],
      checkpointQuiz: [
        {
          question: "In the JavaScript event loop, which queue drains immediately after the current synchronous call stack clears?",
          options: [
            "The macrotask (timer) queue",
            "The microtask queue (Promise callbacks)",
            "The network socket backlog",
          ],
          correctIndex: 1,
        },
        {
          question: "What happens if one Promise rejects inside Promise.all([...])?",
          options: [
            "Promise.all waits for all other promises before resolving with partial results",
            "Promise.all immediately rejects with that first rejection reason",
            "The rejected promise is silently converted to undefined",
          ],
          correctIndex: 1,
        },
        {
          question: "What defines a JavaScript closure?",
          options: [
            "A class that seals its prototype chain",
            "A function bundled with references to its surrounding lexical environment",
            "A synchronous block wrapped in try/finally",
          ],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "fs-3",
      title: "Modern CSS Layout: Flexbox & Grid",
      description:
        "Design predictable, responsive multi-column interfaces using CSS Grid, Flexbox, fluid spacing, and media queries.",
      prerequisites: ["fs-1"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "css",
      category: "language",
      resources: [
        {
          title: "web.dev: Learn CSS",
          url: "https://web.dev/learn/css",
          type: "course",
        },
        {
          title: "MDN Web Docs: CSS Grid Layout",
          url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "When should you prefer CSS Grid over Flexbox?",
          options: [
            "When aligning items simultaneously along both rows and columns (two-dimensional layout)",
            "Only when animating background colors",
            "When styling inline text spans inside a paragraph",
          ],
          correctIndex: 0,
        },
        {
          question: "What does the CSS `fr` unit represent in a Grid track definition?",
          options: [
            "A fixed fraction of the browser viewport height",
            "A fraction of the available free space inside the grid container",
            "The root font size multiplied by 16 pixels",
          ],
          correctIndex: 1,
        },
        {
          question: "Which property prevents padding and borders from increasing an element's declared width?",
          options: [
            "box-sizing: border-box",
            "overflow: clip",
            "position: relative",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "fs-4",
      title: "DOM APIs, Events & HTTP Fetch",
      description:
        "Handle delegated DOM events, AbortController cancellations, HTTP status codes, and JSON payload parsing safely.",
      prerequisites: ["fs-1", "fs-2"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "mdnwebdocs",
      category: "framework",
      resources: [
        {
          title: "MDN Web Docs: Using the Fetch API",
          url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
          type: "docs",
        },
        {
          title: "MDN Web Docs: Introduction to Events",
          url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why must client code inspect `response.ok` after calling `fetch()`?",
          options: [
            "fetch() only rejects on network failures, not on HTTP 4xx or 5xx responses",
            "fetch() refuses to return headers unless response.ok is read first",
            "response.ok automatically caches the JSON body in localStorage",
          ],
          correctIndex: 0,
        },
        {
          question: "How does event delegation reduce memory overhead in dynamic lists?",
          options: [
            "It attaches a single listener to a parent container and inspects event.target",
            "It compiles DOM handlers into WebAssembly",
            "It pauses event bubbling across the entire document",
          ],
          correctIndex: 0,
        },
        {
          question: "Which Web API cleanly cancels an in-flight fetch request on timeout or unmount?",
          options: ["MutationObserver", "AbortController", "ResizeObserver"],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "fs-5",
      title: "Node.js Runtime & Express REST APIs",
      description:
        "Build modular Express servers with middleware pipelines, structured error handlers, and predictable JSON contracts.",
      prerequisites: ["fs-2"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      iconKey: "nodedotjs",
      category: "framework",
      resources: [
        {
          title: "Node.js Official Learn Guide",
          url: "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs",
          type: "docs",
        },
        {
          title: "Express Official Routing Guide",
          url: "https://expressjs.com/en/guide/routing.html",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "How does Express identify an error-handling middleware function?",
          options: [
            "It accepts four parameters: (err, req, res, next)",
            "It is exported with the name handleError",
            "It is registered using app.catch()",
          ],
          correctIndex: 0,
        },
        {
          question: "Why should `express.json({ limit: '16kb' })` be configured on public JSON endpoints?",
          options: [
            "To cap request body sizes and protect memory against oversized payload abuse",
            "To compress outgoing PNG images automatically",
            "To enable cross-origin cookies without CORS headers",
          ],
          correctIndex: 0,
        },
        {
          question: "Which HTTP status code is most appropriate when rate-limiting rejects excessive client requests?",
          options: ["401 Unauthorized", "429 Too Many Requests", "502 Bad Gateway"],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "fs-6",
      title: "TypeScript Type Systems & Contracts",
      description:
        "Model domain invariants with unions, generics, type narrowing, and shared runtime validation schemas.",
      prerequisites: ["fs-2"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "typescript",
      category: "language",
      resources: [
        {
          title: "TypeScript Handbook",
          url: "https://www.typescriptlang.org/docs/handbook/intro.html",
          type: "docs",
        },
        {
          title: "TypeScript: Everyday Types",
          url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why is `unknown` safer than `any` for external JSON payloads?",
          options: [
            "`unknown` forces explicit type narrowing or runtime schema validation before property access",
            "`unknown` strips invalid fields automatically at runtime",
            "`unknown` skips TypeScript compilation checks",
          ],
          correctIndex: 0,
        },
        {
          question: "What happens to TypeScript type annotations once code is compiled to JavaScript?",
          options: [
            "They remain active as runtime assertions in Node.js",
            "They are erased completely during compilation",
            "They are converted into JSON Schema files automatically",
          ],
          correctIndex: 1,
        },
        {
          question: "Which feature allows narrowing a union type via a shared literal property such as `status`?",
          options: ["Discriminated unions", "Declaration merging", "Ambient namespaces"],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "fs-7",
      title: "Relational Data Modeling & PostgreSQL",
      description:
        "Design normalized tables, foreign keys, indexes, and parameterized queries for durable application state.",
      prerequisites: ["fs-5"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      iconKey: "postgresql",
      category: "data",
      resources: [
        {
          title: "PostgreSQL Official Tutorial",
          url: "https://www.postgresql.org/docs/current/tutorial.html",
          type: "docs",
        },
        {
          title: "PostgreSQL Indexes Overview",
          url: "https://www.postgresql.org/docs/current/indexes.html",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "What is the primary security reason for using parameterized SQL queries?",
          options: [
            "They separate SQL syntax from user values to prevent SQL injection",
            "They encrypt the database disk volume automatically",
            "They eliminate the need for foreign key constraints",
          ],
          correctIndex: 0,
        },
        {
          question: "Which trade-off comes with adding B-tree indexes to a heavily written table?",
          options: [
            "Faster read lookups at the cost of extra disk space and write maintenance overhead",
            "Slower SELECT queries and faster INSERT throughput",
            "Automatic removal of NULL values from indexed columns",
          ],
          correctIndex: 0,
        },
        {
          question: "What does a foreign key constraint guarantee?",
          options: [
            "Referential integrity between a child row and an existing parent row",
            "That every column in a table is globally unique across databases",
            "Automatic full-text search indexing",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "fs-8",
      title: "React Components, Hooks & State",
      description:
        "Build declarative component trees with controlled inputs, effect cleanups, and predictable client state stores.",
      prerequisites: ["fs-3", "fs-4", "fs-6"],
      estimatedHours: 6,
      status: "locked",
      isRemedial: false,
      iconKey: "react",
      category: "framework",
      resources: [
        {
          title: "React Official Learn Documentation",
          url: "https://react.dev/learn",
          type: "docs",
        },
        {
          title: "React: Synchronizing with Effects",
          url: "https://react.dev/learn/synchronizing-with-effects",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should list items rendered via `.map()` use stable unique IDs as `key` instead of array indexes?",
          options: [
            "Stable keys let React preserve component identity when items are inserted, reordered, or deleted",
            "Array indexes throw syntax errors in React 19",
            "Keys are sent directly to the backend API as query parameters",
          ],
          correctIndex: 0,
        },
        {
          question: "When does a React `useEffect` cleanup function execute?",
          options: [
            "Before the effect re-runs on dependency changes and when the component unmounts",
            "Only when the browser tab is closed",
            "Before the very first render occurs",
          ],
          correctIndex: 0,
        },
        {
          question: "Why should React state updates treat objects and arrays as immutable?",
          options: [
            "Reference equality checks require new references so React detects changes and re-renders reliably",
            "JavaScript forbids mutating objects inside components",
            "Mutating arrays triggers automatic CSS transitions",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "fs-9",
      title: "Application Security, CORS & Input Validation",
      description:
        "Harden web apps against XSS, untrusted URL schemes, secret leaks, and permissive cross-origin policies.",
      prerequisites: ["fs-5", "fs-7"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "owasp",
      category: "security",
      resources: [
        {
          title: "OWASP Top 10 Web Application Security Risks",
          url: "https://owasp.org/www-project-top-ten/",
          type: "docs",
        },
        {
          title: "MDN Web Docs: Cross-Origin Resource Sharing (CORS)",
          url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why must LLM-generated resource URLs be validated for `https://` or `http://` before rendering links?",
          options: [
            "To block executable URI schemes like `javascript:` or `data:` that enable XSS",
            "Because browsers cannot open URLs longer than 30 characters",
            "To bypass TLS certificate verification",
          ],
          correctIndex: 0,
        },
        {
          question: "What security risk occurs if an API key is prefixed with `VITE_` in a Vite client app?",
          options: [
            "Vite embeds `VITE_` variables into the public client bundle where anyone can extract them",
            "Vite deletes the key during production builds",
            "The server rejects all incoming GET requests",
          ],
          correctIndex: 0,
        },
        {
          question: "What does setting `X-Content-Type-Options: nosniff` mitigate?",
          options: [
            "MIME-type sniffing attacks where browsers execute non-script responses as scripts",
            "Brute-force password guessing",
            "Slow database table scans",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "fs-10",
      title: "Production Build, Testing & Deployment",
      description:
        "Bundle assets cleanly, configure environment boundaries, and validate full-stack flows before shipping.",
      prerequisites: ["fs-8", "fs-9"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "vite",
      category: "devops",
      resources: [
        {
          title: "Vite: Building for Production",
          url: "https://vite.dev/guide/build",
          type: "docs",
        },
        {
          title: "web.dev: Performance & Core Web Vitals",
          url: "https://web.dev/explore/learn-core-web-vitals",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should automated type-checking and tests run against production builds before deployment?",
          options: [
            "They catch dead-code issues, broken imports, and environment assumptions early",
            "Production builds automatically fix failing assertions",
            "Vite skips bundling TypeScript unless tests run first",
          ],
          correctIndex: 0,
        },
        {
          question: "What is the purpose of keeping `.env.local` out of Git while committing `.env.example`?",
          options: [
            "Protect real secrets from repository leaks while documenting required variable names for teammates",
            "Speed up Vite HMR file watching",
            "Allow browsers to read server credentials directly",
          ],
          correctIndex: 0,
        },
        {
          question: "Which header prevents a deployed web app from being embedded inside a malicious iframe (clickjacking)?",
          options: [
            "X-Frame-Options: DENY (or CSP frame-ancestors 'none')",
            "Cache-Control: public",
            "Access-Control-Allow-Methods: GET",
          ],
          correctIndex: 0,
        },
      ],
    },
  ],
};

export const MACHINE_LEARNING_PATH: LearningPath = {
  pathId: "11111111-1111-4111-8111-111111111102",
  topic: "Machine Learning",
  level: "intermediate",
  goal: "Design, evaluate, and deploy reliable supervised and neural ML models.",
  weeklyHours: 8,
  iconKey: "pytorch",
  category: "ml",
  nodes: [
    {
      id: "ml-1",
      title: "Python Scientific Stack & NumPy",
      description:
        "Vectorize numerical workloads with NumPy ndarrays, broadcasting rules, and memory-efficient slicing.",
      prerequisites: [],
      estimatedHours: 4,
      status: "available",
      isRemedial: false,
      iconKey: "numpy",
      category: "ml",
      resources: [
        {
          title: "NumPy: The Absolute Basics for Beginners",
          url: "https://numpy.org/doc/stable/user/absolute_beginners.html",
          type: "docs",
        },
        {
          title: "Python Official Tutorial",
          url: "https://docs.python.org/3/tutorial/index.html",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why do vectorized NumPy operations dramatically outperform Python `for` loops on large arrays?",
          options: [
            "Operations execute in contiguous typed memory via compiled C loops without per-element interpreter overhead",
            "NumPy runs every array element on separate cloud servers",
            "NumPy converts floating-point values into strings",
          ],
          correctIndex: 0,
        },
        {
          question: "When are two NumPy array dimensions compatible for broadcasting?",
          options: [
            "When they are equal, or one of them is 1",
            "Only when both arrays have identical total element counts",
            "Only when both arrays are 1-dimensional vectors",
          ],
          correctIndex: 0,
        },
        {
          question: "What does `arr.shape` return for a matrix with 120 samples and 8 features?",
          options: ["(8, 120)", "(120, 8)", "960"],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "ml-2",
      title: "Linear Algebra & Matrix Gradients",
      description:
        "Connect dot products, matrix transformations, eigenvalues, and partial derivatives to gradient-based learning.",
      prerequisites: [],
      estimatedHours: 5,
      status: "available",
      isRemedial: false,
      category: "ml",
      resources: [
        {
          title: "Google Machine Learning Crash Course",
          url: "https://developers.google.com/machine-learning/crash-course",
          type: "course",
        },
        {
          title: "freeCodeCamp: Machine Learning with Python",
          url: "https://www.freecodecamp.org/learn/machine-learning-with-python/",
          type: "interactive",
        },
      ],
      checkpointQuiz: [
        {
          question: "In gradient descent, why do we update parameters in the negative direction of the loss gradient?",
          options: [
            "The gradient points toward steepest ascent, so stepping opposite moves toward lower loss",
            "Negative steps guarantee zero training error on step one",
            "Positive gradients only exist for classification tasks",
          ],
          correctIndex: 0,
        },
        {
          question: "If matrix A is (3 x 4) and matrix B is (4 x 2), what is the shape of A * B?",
          options: ["(4 x 4)", "(3 x 2)", "(2 x 3)"],
          correctIndex: 1,
        },
        {
          question: "What happens if the learning rate is set far too high during gradient descent?",
          options: [
            "Parameter updates overshoot the minimum and loss can oscillate or diverge",
            "The model stops computing derivatives after epoch 1",
            "Training data automatically balances itself",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-3",
      title: "Data Cleaning & Feature Engineering",
      description:
        "Inspect distributions, handle missing values without data leakage, and encode categorical and numerical features.",
      prerequisites: ["ml-1"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "pandas",
      category: "data",
      resources: [
        {
          title: "pandas: 10 Minutes to pandas",
          url: "https://pandas.pydata.org/docs/user_guide/10min.html",
          type: "docs",
        },
        {
          title: "scikit-learn: Preprocessing Data",
          url: "https://scikit-learn.org/stable/modules/preprocessing.html",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why must a feature scaler (`StandardScaler`) be fit ONLY on the training split?",
          options: [
            "Fitting on the full dataset leaks test-set mean and variance statistics into training",
            "Test datasets do not support floating-point transformations",
            "Calling fit() on test data deletes labels",
          ],
          correctIndex: 0,
        },
        {
          question: "Why is one-hot encoding preferred over arbitrary integer labels for nominal categories like city names?",
          options: [
            "It avoids implying a false numeric ordering or distance between unrelated categories",
            "It guarantees 100% accuracy on linear models",
            "It reduces feature dimensionality to 1",
          ],
          correctIndex: 0,
        },
        {
          question: "What is the role of `Pipeline` in scikit-learn workflows?",
          options: [
            "Chain preprocessing steps and estimators cleanly so cross-validation avoids leakage",
            "Convert pandas DataFrames into SQL tables",
            "Skip hyperparameter search entirely",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-4",
      title: "Probability, Loss & Maximum Likelihood",
      description:
        "Ground MSE, cross-entropy loss, Bayes' theorem, and regularization penalties in probabilistic modeling.",
      prerequisites: ["ml-2"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      category: "ml",
      resources: [
        {
          title: "Google ML Crash Course: Descending into ML",
          url: "https://developers.google.com/machine-learning/crash-course/linear-regression",
          type: "article",
        },
        {
          title: "scikit-learn: User Guide",
          url: "https://scikit-learn.org/stable/user_guide.html",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Which loss function is standard for binary classification with probabilistic outputs?",
          options: [
            "Binary cross-entropy (log loss)",
            "Mean absolute percentage error",
            "Silhouette score",
          ],
          correctIndex: 0,
        },
        {
          question: "What effect does L2 regularization (Ridge penalty) have on model weights?",
          options: [
            "Shrinks large weights smoothly toward zero to reduce overfitting",
            "Forces all feature inputs to binary 0 or 1",
            "Doubles the learning rate every epoch",
          ],
          correctIndex: 0,
        },
        {
          question: "When dataset classes are heavily imbalanced (99% negative, 1% positive), why is raw accuracy misleading?",
          options: [
            "A trivial model predicting only the majority class achieves 99% accuracy while missing every positive case",
            "Accuracy cannot be computed when classes are unequal",
            "Imbalanced datasets always have zero variance",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-5",
      title: "Linear & Regularized Regression",
      description:
        "Model continuous targets, interpret coefficients, diagnose residuals, and balance Ridge vs. Lasso penalties.",
      prerequisites: ["ml-3", "ml-4"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      iconKey: "scikitlearn",
      category: "ml",
      resources: [
        {
          title: "scikit-learn: Linear Models",
          url: "https://scikit-learn.org/stable/modules/linear_model.html",
          type: "docs",
        },
        {
          title: "Google ML Crash Course: Linear Regression",
          url: "https://developers.google.com/machine-learning/crash-course/linear-regression",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "How does Lasso (L1) regularization differ practically from Ridge (L2) regularization?",
          options: [
            "L1 tends to drive less informative weights to exact zero, performing implicit feature selection",
            "L1 works only for image recognition tasks",
            "L1 increases model weight magnitudes without bound",
          ],
          correctIndex: 0,
        },
        {
          question: "Why is Root Mean Squared Error (RMSE) often easier to interpret than MSE?",
          options: [
            "RMSE shares the same units as the target variable",
            "RMSE is bounded strictly between 0 and 1",
            "RMSE ignores large outlier errors completely",
          ],
          correctIndex: 0,
        },
        {
          question: "What might strongly curved patterns in a linear model's residual plot indicate?",
          options: [
            "Non-linear relationships in the data that a purely linear model is underfitting",
            "That the test split has too many rows",
            "That regularization should be removed completely",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-6",
      title: "Classification, Decision Trees & Ensembles",
      description:
        "Master logistic regression, decision boundaries, random forests, and gradient-boosted trees for tabular data.",
      prerequisites: ["ml-3", "ml-4"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      iconKey: "scikitlearn",
      category: "ml",
      resources: [
        {
          title: "scikit-learn: Ensemble Methods",
          url: "https://scikit-learn.org/stable/modules/ensemble.html",
          type: "docs",
        },
        {
          title: "Google ML Crash Course: Logistic Regression",
          url: "https://developers.google.com/machine-learning/crash-course/logistic-regression",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "How does a Random Forest reduce the high variance of individual deep decision trees?",
          options: [
            "By averaging predictions across trees trained on bootstrap samples and random feature subsets",
            "By forcing every tree to have depth 1 only",
            "By removing all categorical features prior to training",
          ],
          correctIndex: 0,
        },
        {
          question: "How does Gradient Boosting differ from Bagging (Random Forests)?",
          options: [
            "Boosting fits trees sequentially, each correcting the residual errors of the previous ensemble",
            "Boosting trains completely independent trees without weights",
            "Boosting cannot be used for classification problems",
          ],
          correctIndex: 0,
        },
        {
          question: "What function maps linear logits into probabilities between 0 and 1 in logistic regression?",
          options: ["ReLU", "Sigmoid", "Softmax argmax"],
          correctIndex: 1,
        },
      ],
    },
    {
      id: "ml-7",
      title: "Cross-Validation & Model Evaluation",
      description:
        "Select metrics aligned with business risk (precision/recall, ROC-AUC, PR-AUC) and diagnose bias vs. variance.",
      prerequisites: ["ml-5", "ml-6"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "scikitlearn",
      category: "ml",
      resources: [
        {
          title: "scikit-learn: Cross-Validation",
          url: "https://scikit-learn.org/stable/modules/cross_validation.html",
          type: "docs",
        },
        {
          title: "scikit-learn: Model Evaluation & Metrics",
          url: "https://scikit-learn.org/stable/modules/model_evaluation.html",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "If a model gets 99% accuracy on training data but 64% on validation data, what is occurring?",
          options: [
            "High variance (overfitting) to noise in the training set",
            "High bias (underfitting) across all splits",
            "Perfect generalization",
          ],
          correctIndex: 0,
        },
        {
          question: "When screening for a rare medical condition where missed positive cases are costly, which metric matters most?",
          options: [
            "Recall (and Precision-Recall trade-off analysis)",
            "Training loss wall-clock speed",
            "R-squared score",
          ],
          correctIndex: 0,
        },
        {
          question: "Why use Stratified K-Fold instead of standard K-Fold for imbalanced classification?",
          options: [
            "It preserves approximate class proportions across every fold",
            "It triples the size of the test dataset",
            "It removes the need for a held-out evaluation set",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-8",
      title: "Neural Networks & Backpropagation",
      description:
        "Build multi-layer perceptrons in PyTorch, trace automatic differentiation, and stabilize training with normalization.",
      prerequisites: ["ml-2", "ml-5"],
      estimatedHours: 6,
      status: "locked",
      isRemedial: false,
      iconKey: "pytorch",
      category: "ml",
      resources: [
        {
          title: "PyTorch Tutorials: Learn the Basics",
          url: "https://pytorch.org/tutorials/beginner/basics/intro.html",
          type: "course",
        },
        {
          title: "Google ML Crash Course: Neural Networks",
          url: "https://developers.google.com/machine-learning/crash-course/neural-networks",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why are non-linear activation functions (like ReLU or GELU) essential between hidden layers?",
          options: [
            "Without non-linearities, stacked linear layers collapse into a single linear transformation",
            "Activation functions eliminate the need for backpropagation",
            "Non-linear activations guarantee zero memory allocation",
          ],
          correctIndex: 0,
        },
        {
          question: "In a PyTorch training loop, why must `optimizer.zero_grad()` be called each iteration?",
          options: [
            "PyTorch accumulates gradients by default across `.backward()` calls",
            "It resets the model weights back to random initialization",
            "It moves tensors from GPU back to CPU",
          ],
          correctIndex: 0,
        },
        {
          question: "What problem do residual (skip) connections primarily alleviate in deep neural networks?",
          options: [
            "Vanishing gradients and optimization degradation in deep stacks",
            "Overly large CSV file headers",
            "Missing training labels",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-9",
      title: "Representation Learning & Attention",
      description:
        "Understand dense embeddings, self-attention mechanics, positional encoding, and fine-tuning pretrained backbones.",
      prerequisites: ["ml-8"],
      estimatedHours: 6,
      status: "locked",
      isRemedial: false,
      iconKey: "pytorch",
      category: "ml",
      resources: [
        {
          title: "PyTorch: Transformer Layers Documentation",
          url: "https://pytorch.org/docs/stable/nn.html#transformer-layers",
          type: "docs",
        },
        {
          title: "Google ML Crash Course: Embeddings",
          url: "https://developers.google.com/machine-learning/crash-course/embeddings",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "What is the key role of scaled dot-product self-attention in a Transformer?",
          options: [
            "Compute context-weighted interactions across all tokens regardless of sequence distance",
            "Replace all matrix multiplications with decision trees",
            "Discard token ordering information permanently",
          ],
          correctIndex: 0,
        },
        {
          question: "Why do Transformer architectures add positional encodings to token embeddings?",
          options: [
            "Self-attention is permutation-equivariant and has no built-in notion of token order",
            "Positional encodings compress vocabulary size by half",
            "They act as L1 weight decay during inference",
          ],
          correctIndex: 0,
        },
        {
          question: "What is the purpose of dividing QK^T by sqrt(d_k) before softmax?",
          options: [
            "Prevent large dot products from pushing softmax into regions with vanishing gradients",
            "Force output embeddings to be integers",
            "Eliminate the value (V) projection matrix",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-10",
      title: "Production ML Serving & Monitoring",
      description:
        "Package reproducible inference artifacts, track data drift, and verify latency budgets in production.",
      prerequisites: ["ml-7", "ml-9"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "mlflow",
      category: "devops",
      resources: [
        {
          title: "PyTorch: Saving and Loading Models",
          url: "https://pytorch.org/tutorials/beginner/saving_loading_models.html",
          type: "docs",
        },
        {
          title: "Google ML Crash Course: Production ML Systems",
          url: "https://developers.google.com/machine-learning/crash-course/production-ml-systems",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should model artifacts bundle preprocessing transforms alongside learned weights?",
          options: [
            "To guarantee identical feature scaling and encoding between training and serving (preventing training-serving skew)",
            "To avoid storing model hyperparameters",
            "To allow browsers to train models inside HTML",
          ],
          correctIndex: 0,
        },
        {
          question: "What does concept drift describe in a deployed ML system?",
          options: [
            "A change in the relationship between input features and the true target over time",
            "A temporary CPU spike during model serialization",
            "Renaming an internal Python variable",
          ],
          correctIndex: 0,
        },
        {
          question: "Which PyTorch context manager disables gradient tracking to speed up inference and cut memory usage?",
          options: ["torch.no_grad()", "torch.autograd.detect_anomaly()", "torch.train()"],
          correctIndex: 0,
        },
      ],
    },
  ],
};

export const UI_UX_ENGINEERING_PATH: LearningPath = {
  pathId: "11111111-1111-4111-8111-111111111103",
  topic: "UI/UX Engineering",
  level: "beginner",
  goal: "Craft accessible, intentional interfaces and design systems in React & CSS.",
  weeklyHours: 6,
  iconKey: "figma",
  category: "design",
  nodes: [
    {
      id: "ux-1",
      title: "Visual Hierarchy, Grids & Spatial Rhythm",
      description:
        "Control attention with scale contrast, alignment grids, whitespace ratios, and scannable layout density.",
      prerequisites: [],
      estimatedHours: 3,
      status: "available",
      isRemedial: false,
      iconKey: "materialdesign",
      category: "design",
      resources: [
        {
          title: "Material Design 3: Layout Foundations",
          url: "https://m3.material.io/foundations/layout/understanding-layout/overview",
          type: "docs",
        },
        {
          title: "web.dev: Learn Responsive Design",
          url: "https://web.dev/learn/design",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "What does the Gestalt principle of proximity tell us about spacing in UI design?",
          options: [
            "Elements placed closer together are perceived as a related group without needing heavy borders",
            "Every card on a screen should have identical margins on all sides",
            "Elements should always be centered inside full-width containers",
          ],
          correctIndex: 0,
        },
        {
          question: "Why are 4px/8px spatial scales widely used in interface design systems?",
          options: [
            "They establish consistent rhythmic alignment across typography, padding, and layout gutters",
            "Browsers cannot render odd pixel padding values",
            "They double CSS rendering frame rates automatically",
          ],
          correctIndex: 0,
        },
        {
          question: "What happens when every card, badge, and label uses bright accent colors simultaneously?",
          options: [
            "Visual hierarchy collapses because nothing stands out as the primary focal point",
            "Users scan forms 3x faster",
            "Contrast compliance automatically improves",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-2",
      title: "Typography, Color & Contrast Systems",
      description:
        "Pair readable UI and monospace typefaces, define disciplined neutral ramps, and verify WCAG contrast ratios.",
      prerequisites: [],
      estimatedHours: 3,
      status: "available",
      isRemedial: false,
      category: "design",
      resources: [
        {
          title: "web.dev: Typography & Readability",
          url: "https://web.dev/learn/design/typography",
          type: "article",
        },
        {
          title: "MDN Web Docs: Color Contrast",
          url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/Understanding_WCAG/Perceivable/Color_contrast",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "What is the minimum WCAG AA contrast ratio required for normal body text?",
          options: ["2.5:1", "4.5:1", "7.0:1"],
          correctIndex: 1,
        },
        {
          question: "Why should status indicators never rely solely on color (e.g., red vs. green dots without labels or icons)?",
          options: [
            "Users with color-vision deficiency or screen readers cannot distinguish color alone",
            "CSS variables cannot store green hex codes",
            "Screen contrast drops to zero in light mode",
          ],
          correctIndex: 0,
        },
        {
          question: "What line length (measure) generally maximizes reading comfort for prose blocks?",
          options: [
            "Roughly 50–75 characters per line",
            "15–20 characters per line",
            "140+ characters spanning edge-to-edge",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-3",
      title: "Information Architecture & User Flows",
      description:
        "Map task flows, progressive disclosure, empty states, and clear error recovery paths before writing UI code.",
      prerequisites: ["ux-1"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      category: "concept",
      resources: [
        {
          title: "Nielsen Norman Group: 10 Usability Heuristics",
          url: "https://www.nngroup.com/articles/ten-usability-heuristics/",
          type: "article",
        },
        {
          title: "Material Design 3: Communication & States",
          url: "https://m3.material.io/foundations/interaction/states/overview",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "What does progressive disclosure achieve in complex workspaces?",
          options: [
            "Shows essential controls upfront while revealing advanced details on demand (e.g., in an inspector drawer)",
            "Hides navigation links until a user reloads the page",
            "Replaces text labels with animations",
          ],
          correctIndex: 0,
        },
        {
          question: "Which usability heuristic emphasizes keeping users informed about what is happening in real time?",
          options: [
            "Visibility of system status",
            "Aesthetic and minimalist design",
            "Flexibility and efficiency of use",
          ],
          correctIndex: 0,
        },
        {
          question: "How should destructive actions like clearing saved data be designed?",
          options: [
            "Paired with clear wording and an explicit confirmation or undo safeguard",
            "Triggered automatically on hover",
            "Disguised as primary save buttons",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-4",
      title: "Accessible Interaction & Keyboard Navigation",
      description:
        "Implement keyboard shortcuts, focus rings, ARIA landmarks, and reduced-motion support across interactive controls.",
      prerequisites: ["ux-1", "ux-2"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      category: "design",
      resources: [
        {
          title: "W3C WAI: Accessibility Fundamentals",
          url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
          type: "docs",
        },
        {
          title: "web.dev: Learn Accessibility",
          url: "https://web.dev/learn/accessibility",
          type: "course",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should `:focus-visible` outlines never be removed without providing an equally clear focus style?",
          options: [
            "Keyboard-only users depend on visible focus indicators to know which control is active",
            "Removing outlines breaks CSS Grid tracks",
            "Screen readers refuse to read buttons without CSS outlines",
          ],
          correctIndex: 0,
        },
        {
          question: "What does supporting `prefers-reduced-motion: reduce` do?",
          options: [
            "Respects user OS preferences by toning down or replacing large spatial animations",
            "Disables all JavaScript click handlers",
            "Reduces font sizes across mobile viewports",
          ],
          correctIndex: 0,
        },
        {
          question: "When a slide-over drawer opens on screen, what keyboard behavior improves accessibility?",
          options: [
            "Allowing Escape to close the drawer and keeping focus reachable inside it",
            "Disabling the Tab key globally",
            "Scrolling the background document to the footer",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-5",
      title: "Interactive Component States & Prototyping",
      description:
        "Design every component state (default, hover, active, focus, loading, empty, error) systematically.",
      prerequisites: ["ux-3"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "figma",
      category: "design",
      resources: [
        {
          title: "Figma Help Center: Guide to Prototyping",
          url: "https://help.figma.com/hc/en-us",
          type: "docs",
        },
        {
          title: "Material Design 3: Interaction States",
          url: "https://m3.material.io/foundations/interaction/states/state-layers",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should interactive components define explicit loading and error states up front?",
          options: [
            "Network operations can lag or fail, and silent UI freezes confuse users",
            "Loading spinners replace the need for backend validation",
            "Error states eliminate all unit testing",
          ],
          correctIndex: 0,
        },
        {
          question: "How do optimistic or skeleton loading states improve perceived performance?",
          options: [
            "They preserve layout stability and show structural progress instead of blank flashes",
            "They compress JSON payloads over HTTP",
            "They bypass browser layout calculations",
          ],
          correctIndex: 0,
        },
        {
          question: "What distinguishes a 'disabled' control from a 'read-only' or 'locked' state in a workflow UI?",
          options: [
            "Locked/unavailable states should explain why an item is locked (e.g., unmet prerequisites) rather than just dimming silently",
            "Disabled controls always trigger form submission",
            "There is no difference in user comprehension",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-6",
      title: "Design Tokens & Utility-First Styling",
      description:
        "Translate color, surface, border, and typography tokens into clean Tailwind CSS themes without visual clutter.",
      prerequisites: ["ux-2", "ux-4"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      iconKey: "tailwindcss",
      category: "design",
      resources: [
        {
          title: "Tailwind CSS Official Documentation",
          url: "https://tailwindcss.com/docs",
          type: "docs",
        },
        {
          title: "Material Design 3: Design Tokens",
          url: "https://m3.material.io/foundations/design-tokens/overview",
          type: "article",
        },
      ],
      checkpointQuiz: [
        {
          question: "What is the benefit of semantic design tokens (e.g., surface, accent, border) over raw hex literals scattered in components?",
          options: [
            "Consistent theming and single-source updates across all UI surfaces",
            "Tokens prevent React components from re-rendering",
            "Browsers compile CSS faster only when tokens use uppercase names",
          ],
          correctIndex: 0,
        },
        {
          question: "Why do `tabular-nums` (`font-variant-numeric: tabular-nums`) matter for counters and hours readouts?",
          options: [
            "Every digit occupies equal width so live progress numbers don't jitter horizontally when updating",
            "It turns numbers into clickable links",
            "It increases font weight automatically",
          ],
          correctIndex: 0,
        },
        {
          question: "Which CSS property controls crisp single-pixel hairline separation on light studio surfaces?",
          options: ["1px solid borders with subtle neutral contrast", "Heavy multi-layer drop shadows", "4px neon outer glows"],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-7",
      title: "Functional Motion & Physics Choreography",
      description:
        "Use spring-damped transitions and spatial camera cues strictly to clarify orientation and state changes.",
      prerequisites: ["ux-5", "ux-6"],
      estimatedHours: 3,
      status: "locked",
      isRemedial: false,
      iconKey: "framer",
      category: "design",
      resources: [
        {
          title: "web.dev: CSS and JavaScript Animations Guide",
          url: "https://web.dev/articles/animations-guide",
          type: "article",
        },
        {
          title: "Material Design 3: Motion Overview",
          url: "https://m3.material.io/styles/motion/overview",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Which CSS properties can browsers animate on the GPU compositor without triggering expensive layout reflows?",
          options: [
            "`transform` and `opacity`",
            "`width`, `height`, and `top`",
            "`border-width` and `margin-left`",
          ],
          correctIndex: 0,
        },
        {
          question: "Why should a 3D spatial workspace avoid gratuitous idle auto-rotation?",
          options: [
            "Constant movement makes clicking nodes harder, distracts reading, and can cause motion discomfort",
            "Three.js does not support camera rotation",
            "Auto-rotation deletes WebGL buffers",
          ],
          correctIndex: 0,
        },
        {
          question: "What characterizes a well-damped drawer spring (`stiffness: 300, damping: 30`)?",
          options: [
            "Crisp arrival with little to no distracting bounce",
            "Minutes of oscillating overshoot",
            "Instant teleportation with zero interpolation",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-8",
      title: "Responsive Adaptation & Usability Testing",
      description:
        "Verify mobile/desktop viewports, touch targets, keyboard parity, and task completion in real user sessions.",
      prerequisites: ["ux-5", "ux-4"],
      estimatedHours: 4,
      status: "locked",
      isRemedial: false,
      category: "design",
      resources: [
        {
          title: "Nielsen Norman Group: Usability Testing 101",
          url: "https://www.nngroup.com/articles/usability-testing-101/",
          type: "article",
        },
        {
          title: "web.dev: Responsive Web Design Basics",
          url: "https://web.dev/articles/responsive-web-design-basics",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why offer a structured List View fallback alongside an interactive 3D graph canvas?",
          options: [
            "It guarantees full keyboard/screen-reader accessibility and effortless scanning on constrained viewports",
            "Because WebGL cannot render text anywhere",
            "To double localStorage usage",
          ],
          correctIndex: 0,
        },
        {
          question: "What minimum touch target size is recommended for comfortable mobile tapping?",
          options: ["16 x 16 px", "At least 44 x 44 px", "8 x 8 px"],
          correctIndex: 1,
        },
        {
          question: "During a usability test, what should a facilitator primarily observe?",
          options: [
            "Where users hesitate, misunderstand labels, or fail tasks on their own without leading hints",
            "Whether users compliment the color palette",
            "Only the developer's local machine CPU temperature",
          ],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ux-9",
      title: "Component Architecture & Design Systems",
      description:
        "Compose reusable, accessible UI primitives with clean prop APIs, strict contrast, and predictable states.",
      prerequisites: ["ux-7", "ux-8"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      iconKey: "react",
      category: "framework",
      resources: [
        {
          title: "React: Thinking in React",
          url: "https://react.dev/learn/thinking-in-react",
          type: "docs",
        },
        {
          title: "W3C WAI: ARIA Authoring Practices Guide",
          url: "https://www.w3.org/WAI/ARIA/apg/",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: "Why should a design system separate primitive UI components from business-specific store logic?",
          options: [
            "Primitives remain predictable, testable, and reusable across different features and views",
            "React forbids importing hooks inside component folders",
            "CSS styles only apply to stateless functions",
          ],
          correctIndex: 0,
        },
        {
          question: "What makes a live 3–5 minute product demo feel trustworthy and engineered rather than brittle?",
          options: [
            "Calm studio hierarchy, clear state feedback, zero broken links, and resilient fallback handling",
            "Flashing neon glow effects on every border",
            "Hiding interactive controls behind undocumented shortcuts",
          ],
          correctIndex: 0,
        },
        {
          question: "When rendering external reference links inside a UI drawer, which attributes protect against tabnabbing?",
          options: [
            "`target=\"_blank\" rel=\"noopener noreferrer\"`",
            "`target=\"_self\" download`",
            "`rel=\"prefetch\"`",
          ],
          correctIndex: 0,
        },
      ],
    },
  ],
};

export const FALLBACK_PATHS: readonly LearningPath[] = [
  FULL_STACK_WEB_DEV_PATH,
  MACHINE_LEARNING_PATH,
  UI_UX_ENGINEERING_PATH,
];
