import { useEffect, useState, type FormEvent } from 'react'
import type { FileNode, FilePreview, SearchHistoryItem } from '../../../shared/models'
import { api } from '../lib/api'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FilesPage(): React.JSX.Element {
  const [root, setRoot] = useState<string | null>(null)
  const [relativePath, setRelativePath] = useState('')
  const [entries, setEntries] = useState<FileNode[]>([])
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<FileNode[] | null>(null)
  const [searchTruncated, setSearchTruncated] = useState(false)
  const [preview, setPreview] = useState<FilePreview | null>(null)
  const [history, setHistory] = useState<SearchHistoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const init = async (): Promise<void> => {
      setLoading(true)
      try {
        const [currentRoot, items] = await Promise.all([api.files.getRoot(), api.history.list()])
        if (!active) return

        setRoot(currentRoot)
        setHistory(items)

        if (currentRoot) {
          const result = await api.files.list('')
          if (!active) return
          setRelativePath(result.relativePath)
          setEntries(result.entries)
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    }

    void init()

    return () => {
      active = false
    }
  }, [])

  const loadDirectory = async (path: string): Promise<void> => {
    setLoading(true)
    setError('')
    try {
      const result = await api.files.list(path)
      setRelativePath(result.relativePath)
      setEntries(result.entries)
      setMatches(null)
      setSearchTruncated(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSelectRoot = async (): Promise<void> => {
    setError('')
    setStatus('')
    try {
      const result = await api.files.selectRoot()
      if (result.canceled || !result.root) return

      setRoot(result.root)
      setQuery('')
      setMatches(null)
      setPreview(null)
      setSearchTruncated(false)
      await loadDirectory('')
      setHistory(await api.history.list())
      setStatus('已选择根目录')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const runSearch = async (keyword: string): Promise<void> => {
    const trimmed = keyword.trim()
    if (!trimmed) {
      setError('请输入搜索关键字')
      return
    }

    setLoading(true)
    setError('')
    setStatus('')
    try {
      const result = await api.files.search(trimmed)
      setMatches(result.matches)
      setSearchTruncated(result.truncated)
      setHistory(await api.history.list())
      setStatus(`找到 ${result.matches.length} 个匹配${result.truncated ? '（结果已截断）' : ''}`)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void runSearch(query)
  }

  const handleHistoryClick = (keyword: string): void => {
    setQuery(keyword)
    void runSearch(keyword)
  }

  const handleClearHistory = async (): Promise<void> => {
    setError('')
    try {
      await api.history.clear()
      setHistory([])
      setStatus('搜索历史已清空')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handlePreview = async (relativePathToFile: string): Promise<void> => {
    setError('')
    try {
      setPreview(await api.files.readText(relativePathToFile))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleEntry = (entry: FileNode): void => {
    if (entry.isDirectory) {
      void loadDirectory(entry.relativePath)
    } else {
      void handlePreview(entry.relativePath)
    }
  }

  const handleUp = (): void => {
    if (!relativePath) return
    const parent = relativePath.split('/').slice(0, -1).join('/')
    void loadDirectory(parent)
  }

  const searchResults = matches
  const displayedEntries = searchResults ?? entries

  return (
    <section className="page files-page">
      <header className="page-header">
        <h1>Files</h1>
        <p className="page-lead">
          fs/promises 读取根目录，搜索记录写入 SQLite（userData/app.db）。
        </p>
      </header>

      <div className="panel files-panel">
        <div className="files-toolbar">
          <button type="button" onClick={() => void handleSelectRoot()}>
            Select Root
          </button>
          <span className="files-root" title={root ?? undefined}>
            {root ?? '未选择根目录'}
          </span>
        </div>

        <form className="files-search" onSubmit={handleSearchSubmit}>
          <input
            aria-label="Search keyword"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="按文件名搜索..."
            disabled={!root}
          />
          <button type="submit" disabled={!root || loading}>
            Search
          </button>
          {searchResults && (
            <button type="button" onClick={() => setMatches(null)}>
              Back to Folder
            </button>
          )}
        </form>

        {history.length > 0 && (
          <div className="files-history">
            <span className="files-history-label">Recent</span>
            {history.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                className="history-chip"
                title={item.root}
                onClick={() => handleHistoryClick(item.keyword)}
              >
                {item.keyword}
              </button>
            ))}
            <button
              type="button"
              className="history-clear"
              onClick={() => void handleClearHistory()}
            >
              Clear
            </button>
          </div>
        )}

        <div className="files-body">
          <div className="files-list-pane">
            <div className="files-list-header">
              {searchResults ? (
                <span>
                  搜索结果：{searchResults.length}
                  {searchTruncated ? '（已截断）' : ''}
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    className="files-up"
                    disabled={!relativePath || loading}
                    onClick={handleUp}
                  >
                    Up
                  </button>
                  <span className="files-breadcrumb" title={relativePath}>
                    {relativePath || '/'}
                  </span>
                </>
              )}
            </div>

            <div className="files-items">
              {loading ? (
                <p className="files-empty">加载中...</p>
              ) : displayedEntries.length === 0 ? (
                <p className="files-empty">
                  {searchResults ? '没有匹配的文件' : root ? '当前目录为空' : '请选择根目录'}
                </p>
              ) : (
                displayedEntries.map((entry) => (
                  <button
                    key={entry.relativePath}
                    type="button"
                    className="file-item"
                    title={entry.relativePath}
                    onClick={() => handleEntry(entry)}
                  >
                    <span className="file-kind">{entry.isDirectory ? 'DIR' : 'FILE'}</span>
                    <span className="file-name">{entry.name}</span>
                    {!entry.isDirectory && (
                      <span className="file-size">{formatSize(entry.size)}</span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          {preview && (
            <div className="files-preview">
              <div className="files-preview-header">
                <span title={preview.relativePath}>{preview.relativePath}</span>
                <button type="button" onClick={() => setPreview(null)}>
                  Close
                </button>
              </div>
              <pre className="files-preview-content">{preview.content}</pre>
              <p className="files-preview-note">
                {formatSize(preview.size)}
                {preview.truncated ? ' · 仅显示前 1 MB' : ''}
              </p>
            </div>
          )}
        </div>

        {status && (
          <p className="files-status" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="ipc-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}

export default FilesPage
