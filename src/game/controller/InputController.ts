interface InputControllerOptions {
  target: HTMLElement;
  onJump: () => void;
  onDuckStart: () => void;
  onDuckEnd: () => void;
  onTogglePause: () => void;
  onReset: () => void;
}

export class InputController {
  private readonly options: InputControllerOptions;
  private readonly abortController = new AbortController();

  constructor(options: InputControllerOptions) {
    this.options = options;
    this.bind();
  }

  dispose(): void {
    this.abortController.abort();
  }

  private bind(): void {
    const { signal } = this.abortController;

    window.addEventListener("keydown", this.handleKeyDown, { signal });
    window.addEventListener("keyup", this.handleKeyUp, { signal });
    window.addEventListener("runner:jump", this.handleJumpEvent, { signal });
    window.addEventListener("runner:duck-start", this.handleDuckStartEvent, { signal });
    window.addEventListener("runner:duck-end", this.handleDuckEndEvent, { signal });
    window.addEventListener("runner:toggle-pause", this.handlePauseEvent, { signal });
    window.addEventListener("runner:reset", this.handleResetEvent, { signal });

    this.options.target.addEventListener("pointerdown", this.handlePointerDown, { signal });
    this.options.target.addEventListener("pointerup", this.handlePointerUp, { signal });
    this.options.target.addEventListener("pointercancel", this.handlePointerUp, { signal });
    this.options.target.addEventListener("contextmenu", this.preventMenu, { signal });
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) {
      return;
    }

    if (event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") {
      event.preventDefault();
      this.options.onJump();
    }

    if (event.code === "ArrowDown" || event.code === "KeyS") {
      event.preventDefault();
      this.options.onDuckStart();
    }

    if (event.code === "KeyP") {
      this.options.onTogglePause();
    }

    if (event.code === "KeyR") {
      this.options.onReset();
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (event.code === "ArrowDown" || event.code === "KeyS") {
      this.options.onDuckEnd();
    }
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    this.options.target.setPointerCapture(event.pointerId);

    if (event.button === 2) {
      this.options.onDuckStart();
      return;
    }

    this.options.onJump();
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (this.options.target.hasPointerCapture(event.pointerId)) {
      this.options.target.releasePointerCapture(event.pointerId);
    }

    this.options.onDuckEnd();
  };

  private readonly preventMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private readonly handleJumpEvent = (): void => this.options.onJump();
  private readonly handleDuckStartEvent = (): void => this.options.onDuckStart();
  private readonly handleDuckEndEvent = (): void => this.options.onDuckEnd();
  private readonly handlePauseEvent = (): void => this.options.onTogglePause();
  private readonly handleResetEvent = (): void => this.options.onReset();
}

