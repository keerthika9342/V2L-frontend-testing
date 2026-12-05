import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import {
  getOrCreateChatRoom, getMyChatRooms, getChatMessages, sendMessage,
  markWorkCompleted, leaveReview, getUserReviews,
  type ChatRoom, type ChatMessage, type UserReviews,
} from '../../api/chat'
import {
  MessageCircle, Send, Paperclip, X, Star,
  CheckCircle, FileText, Image as ImageIcon,
  Lock, ChevronRight,
} from 'lucide-react'

// ── helpers ────────────────────────────────────────────────────────────────
const fmtTime = (d: string) =>
  new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
const fmtFull = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

const statusColor: Record<string, string> = {
  open:      'text-blue-600 bg-blue-50',
  assigned:  'text-yellow-600 bg-yellow-50',
  completed: 'text-green-600 bg-green-50',
  reviewed:  'text-purple-600 bg-purple-50',
}

// ── Star Rating ────────────────────────────────────────────────────────────
const StarRating: React.FC<{
  value: number
  onChange?: (v: number) => void
  size?: number
  readonly?: boolean
}> = ({ value, onChange, size = 18, readonly = false }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map(i => (
      <button key={i} type="button" disabled={readonly}
        onClick={() => onChange?.(i)}
        className={`transition ${readonly ? 'cursor-default' : 'hover:scale-110'}`}>
        <Star size={size} className={i <= value ? 'text-amber-400 fill-amber-400' : 'text-gray-300'} />
      </button>
    ))}
  </div>
)

// ── User rating summary (on skill card) ───────────────────────────────────
export const UserRatingSummary: React.FC<{ userId: number }> = ({ userId }) => {
  const { data } = useQuery<UserReviews>({
    queryKey: ['user-reviews', userId],
    queryFn: () => getUserReviews(userId),
    staleTime: 60000,
  })
  if (!data || data.total_reviews === 0)
    return <span className="text-xs text-gray-400">No reviews yet</span>
  return (
    <div className="flex items-center gap-1.5">
      <StarRating value={Math.round(data.avg_rating)} size={13} readonly />
      <span className="text-xs font-medium text-gray-700">{data.avg_rating}</span>
      <span className="text-xs text-gray-400">({data.total_reviews})</span>
    </div>
  )
}

// ── Reviews modal ──────────────────────────────────────────────────────────
export const ReviewsModal: React.FC<{
  userId: number
  userName: string
  open: boolean
  onClose: () => void
}> = ({ userId, userName, open, onClose }) => {
  const { data } = useQuery<UserReviews>({
    queryKey: ['user-reviews', userId],
    queryFn: () => getUserReviews(userId),
    enabled: open,
  })
  return (
    <Modal open={open} onClose={onClose} title={`Reviews — ${userName}`} size="md">
      {!data || data.total_reviews === 0 ? (
        <p className="text-center text-sm text-gray-400 py-6">No reviews yet.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-xl border border-amber-100">
            <div className="text-center">
              <p className="text-3xl font-bold text-amber-500">{data.avg_rating}</p>
              <StarRating value={Math.round(data.avg_rating)} size={14} readonly />
              <p className="text-xs text-gray-500 mt-1">{data.total_reviews} review{data.total_reviews !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {data.reviews.map(r => (
              <div key={r.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{r.reviewer_name}</p>
                    <StarRating value={r.rating} size={13} readonly />
                  </div>
                  <div className="text-right">
                    {r.charge_amount && <p className="text-sm font-semibold text-green-600">₹{r.charge_amount}</p>}
                    <p className="text-xs text-gray-400">{fmtFull(r.created_at)}</p>
                  </div>
                </div>
                {r.comment && <p className="text-sm text-gray-600 mt-2">{r.comment}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  )
}

// ── Chat body (shared between ChatModal and MyChatRoomModal) ───────────────
const ChatBody: React.FC<{
  room: ChatRoom
  currentUserId: number
  isReadOnly: boolean
  otherUserName: string
  onRoomUpdate: (r: ChatRoom) => void
  onReviewDone: () => void
}> = ({ room, currentUserId, isReadOnly, otherUserName, onRoomUpdate, onReviewDone }) => {
  const qc = useQueryClient()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef   = useRef<HTMLInputElement>(null)
  const pollRef        = useRef<ReturnType<typeof setInterval> | null>(null)

  const [messages, setMessages]       = useState<ChatMessage[]>([])
  const [text, setText]               = useState('')
  const [file, setFile]               = useState<File | null>(null)
  const [lastId, setLastId]           = useState(0)
  const [sending, setSending]         = useState(false)
  const [completing, setCompleting]   = useState(false)
  const [reviewModal, setReviewModal] = useState(false)
  const [reviewForm, setReviewForm]   = useState({ rating: 0, comment: '', charge_amount: '' })

  const isHirer     = currentUserId === room.hirer
  const isSkillUser = currentUserId === room.skill_user

  // Load all messages on mount
  useEffect(() => {
    getChatMessages(room.id).then(msgs => {
      setMessages(msgs)
      if (msgs.length) setLastId(msgs[msgs.length - 1].id)
    })
  }, [room.id])

  // Poll every 3 seconds
  const poll = useCallback(() => {
    getChatMessages(room.id, lastId || undefined).then(newMsgs => {
      if (newMsgs.length) {
        setMessages(prev => [...prev, ...newMsgs])
        setLastId(newMsgs[newMsgs.length - 1].id)
      }
    })
  }, [room.id, lastId])

  useEffect(() => {
    pollRef.current = setInterval(poll, 3000)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [poll])

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!text.trim() && !file) return
    setSending(true)
    try {
      const msg = await sendMessage(room.id, text.trim(), file || undefined)
      setMessages(prev => [...prev, msg])
      setLastId(msg.id)
      setText(''); setFile(null)
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || 'Failed to send message.')
    }
    setSending(false)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB.'); return }
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
    if (!allowed.includes(f.type)) { toast.error('Only images and PDFs allowed.'); return }
    setFile(f)
  }

  const handleComplete = async () => {
    setCompleting(true)
    try {
      await markWorkCompleted(room.id)
      onRoomUpdate({ ...room, status: 'completed' })
      toast.success('Work marked as completed! The hirer will now leave a review.')
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || 'Failed to mark complete.')
    }
    setCompleting(false)
  }

  const reviewMut = useMutation({
    mutationFn: () => leaveReview(room.id, {
      rating: reviewForm.rating,
      comment: reviewForm.comment,
      charge_amount: reviewForm.charge_amount || undefined,
    }),
    onSuccess: (review) => {
      toast.success('Review submitted!')
      setReviewModal(false)
      onRoomUpdate({ ...room, status: 'reviewed', review })
      qc.invalidateQueries({ queryKey: ['user-reviews', room.skill_user] })
      qc.invalidateQueries({ queryKey: ['my-chat-rooms'] })
      onReviewDone()
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to submit review.'),
  })

  return (
    <div className="flex flex-col h-[540px]">

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <MessageCircle size={28} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-400">Start the conversation</p>
          </div>
        )}
        {messages.map((msg, idx) => {
          const isMine   = msg.sender === currentUserId
          const showDate = idx === 0 || fmtDate(messages[idx - 1].sent_at) !== fmtDate(msg.sent_at)
          return (
            <React.Fragment key={msg.id}>
              {showDate && (
                <div className="text-center">
                  <span className="text-xs text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-200">
                    {fmtDate(msg.sent_at)}
                  </span>
                </div>
              )}
              <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[70%] space-y-1">
                  {!isMine && <p className="text-xs text-gray-500 px-1">{msg.sender_name}</p>}
                  <div className={`rounded-2xl px-4 py-2.5 ${isMine
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'}`}>
                    {msg.file_type === 'image' && msg.file_url && (
                      <img src={msg.file_url} alt="attachment"
                        className="rounded-lg max-h-48 max-w-full object-cover mb-1 cursor-pointer"
                        onClick={() => window.open(msg.file_url!, '_blank', 'noopener,noreferrer')} />
                    )}
                    {msg.file_type === 'pdf' && msg.file_url && (
                      <a href={msg.file_url} target="_blank" rel="noopener noreferrer"
                        className={`flex items-center gap-2 text-sm underline mb-1 ${isMine ? 'text-blue-100' : 'text-blue-600'}`}>
                        <FileText size={14} /> View PDF
                      </a>
                    )}
                    {msg.text && <p className="text-sm leading-relaxed">{msg.text}</p>}
                  </div>
                  <p className={`text-xs text-gray-400 px-1 ${isMine ? 'text-right' : ''}`}>
                    {fmtTime(msg.sent_at)}
                  </p>
                </div>
              </div>
            </React.Fragment>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Action bar */}
      <div className="px-4 py-2 bg-white border-t border-gray-100">
        {isSkillUser && room.status === 'open' && (
          <button onClick={handleComplete} disabled={completing}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 transition">
            <CheckCircle size={15} />
            {completing ? 'Marking...' : 'Mark Work as Completed'}
          </button>
        )}
        {isHirer && room.status === 'completed' && !room.review && (
          <button onClick={() => setReviewModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition">
            <Star size={15} /> Leave a Review
          </button>
        )}
        {room.status === 'reviewed' && room.review && (
          <div className="flex items-center justify-between text-xs text-gray-500 py-1">
            <span className="flex items-center gap-1 text-green-600 font-medium">
              <CheckCircle size={12} /> Work reviewed
            </span>
            <StarRating value={room.review.rating} size={13} readonly />
            {room.review.charge_amount && (
              <span className="text-green-600 font-semibold">₹{room.review.charge_amount}</span>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      {!isReadOnly && room.status !== 'reviewed' && (
        <div className="px-4 py-3 bg-white border-t border-gray-100">
          {file && (
            <div className="flex items-center gap-2 mb-2 px-3 py-1.5 bg-blue-50 rounded-lg border border-blue-200">
              {file.type.startsWith('image/') ? <ImageIcon size={14} className="text-blue-500" /> : <FileText size={14} className="text-blue-500" />}
              <span className="text-xs text-blue-700 flex-1 truncate">{file.name}</span>
              <span className="text-xs text-blue-400">{(file.size / 1024).toFixed(0)}KB</span>
              <button onClick={() => setFile(null)}><X size={12} className="text-blue-400 hover:text-blue-600" /></button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />
            <button onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition flex-shrink-0"
              title="Attach image or PDF (max 5MB)">
              <Paperclip size={18} />
            </button>
            <input type="text" placeholder="Type a message..."
              value={text} onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
              className="flex-1 px-4 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50" />
            <button onClick={handleSend} disabled={sending || (!text.trim() && !file)}
              className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex-shrink-0">
              <Send size={16} />
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1.5 text-center">Images & PDFs only · Max 5MB</p>
        </div>
      )}

      {isReadOnly && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-center gap-2 text-sm text-gray-400">
          <Lock size={13} /> You can view this chat but cannot send messages
        </div>
      )}

      {/* Review modal */}
      <Modal open={reviewModal} onClose={() => setReviewModal(false)} title="Leave a Review" size="sm">
        <div className="space-y-4">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-3">How was the work by <strong>{otherUserName}</strong>?</p>
            <div className="flex justify-center">
              <StarRating value={reviewForm.rating} onChange={v => setReviewForm(f => ({ ...f, rating: v }))} size={32} />
            </div>
            {reviewForm.rating > 0 && (
              <p className="text-xs text-amber-500 mt-1">
                {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][reviewForm.rating]}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Comment (optional)</label>
            <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3} placeholder="How was the quality of work? Would you recommend?"
              value={reviewForm.comment} onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Charges Paid (₹)</label>
            <input type="number"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. 500"
              value={reviewForm.charge_amount} onChange={e => setReviewForm(f => ({ ...f, charge_amount: e.target.value }))} />
            <p className="text-xs text-gray-400 mt-1">This helps others know typical charges.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReviewModal(false)}>Cancel</Button>
            <Button onClick={() => reviewMut.mutate()} loading={reviewMut.isPending} disabled={reviewForm.rating === 0}>
              <Star size={14} /> Submit Review
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ── Chat Modal (opened from skill person card — hirer side) ───────────────
export const ChatModal: React.FC<{
  open: boolean
  onClose: () => void
  skillUserId: number
  skillUserName: string
  skillId?: number
  skillName?: string
}> = ({ open, onClose, skillUserId, skillUserName, skillId, skillName }) => {
  const currentUser = useAuthStore(s => s.user)
  const [room, setRoom] = useState<ChatRoom | null>(null)

  // FIX: use role instead of is_leader
  const isReadOnly =
    currentUser?.role === 'admin' || currentUser?.role === 'super_admin' ||
    (currentUser?.role === 'leader' && room &&
      currentUser.id !== room.hirer && currentUser.id !== room.skill_user)

  useEffect(() => {
    if (!open) return
    getOrCreateChatRoom(skillUserId, skillId)
      .then(r => setRoom(r))
      .catch(() => toast.error('Failed to open chat.'))
  }, [open, skillUserId, skillId])

  if (!room || !currentUser) return null

  return (
    <Modal open={open} onClose={onClose} title="" size="lg">
      <div className="flex flex-col -mt-4 -mx-1">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
              {skillUserName[0]}
            </div>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{skillUserName}</p>
              <p className="text-xs text-gray-500">{skillName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${statusColor[room.status]}`}>
              {room.status}
            </span>
            {isReadOnly && (
              <span className="flex items-center gap-1 text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                <Lock size={10} /> Read only
              </span>
            )}
          </div>
        </div>

        <ChatBody
          room={room}
          currentUserId={currentUser.id}
          isReadOnly={!!isReadOnly}
          otherUserName={skillUserName}
          onRoomUpdate={setRoom}
          onReviewDone={() => {}}
        />
      </div>
    </Modal>
  )
}

// ── My Chats — list of all rooms for current user ─────────────────────────
export const MyChats: React.FC = () => {
  const currentUser = useAuthStore(s => s.user)
  const [openRoom, setOpenRoom] = useState<ChatRoom | null>(null)

  const { data: rooms = [], isLoading, refetch } = useQuery<ChatRoom[]>({
    queryKey: ['my-chat-rooms'],
    queryFn: getMyChatRooms,
    refetchInterval: 10000, // refresh list every 10 seconds
  })

  if (!currentUser) return null

  const otherUserName = (room: ChatRoom) =>
    currentUser.id === room.hirer ? room.skill_user_name : room.hirer_name

  const isReadOnly = (room: ChatRoom) =>
    currentUser.role === 'admin' || currentUser.role === 'super_admin' ||
    (currentUser.role === 'leader' &&
      currentUser.id !== room.hirer && currentUser.id !== room.skill_user)

  return (
    <div className="space-y-3">
      {isLoading ? (
        <p className="text-sm text-gray-400">Loading chats...</p>
      ) : rooms.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <MessageCircle size={28} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500 text-sm">No chats yet.</p>
          <p className="text-xs text-gray-400 mt-1">Search for a skilled person and click Chat to start.</p>
        </div>
      ) : (
        rooms.map(room => (
          <button key={room.id} onClick={() => setOpenRoom(room)}
            className="w-full flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition text-left">

            {/* Avatar */}
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
              {otherUserName(room)[0]}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-gray-800 text-sm truncate">{otherUserName(room)}</p>
                {room.skill_name && (
                  <span className="text-xs text-gray-400 flex-shrink-0">· {room.skill_name}</span>
                )}
              </div>
              {room.last_message ? (
                <p className="text-xs text-gray-500 mt-0.5 truncate">
                  <span className="font-medium">{room.last_message.sender_name === currentUser.full_name ? 'You' : room.last_message.sender_name}:</span>{' '}
                  {room.last_message.text}
                </p>
              ) : (
                <p className="text-xs text-gray-400 mt-0.5">No messages yet</p>
              )}
            </div>

            {/* Right side */}
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${statusColor[room.status]}`}>
                {room.status}
              </span>
              {room.last_message && (
                <span className="text-xs text-gray-400">{fmtDate(room.last_message.sent_at)}</span>
              )}
              {/* Review badge */}
              {room.review && (
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Star key={i} size={10} className={i <= room.review!.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
                  ))}
                </div>
              )}
            </div>

            <ChevronRight size={15} className="text-gray-300 flex-shrink-0" />
          </button>
        ))
      )}

      {/* Open chat modal */}
      {openRoom && currentUser && (
        <Modal open={!!openRoom} onClose={() => { setOpenRoom(null); refetch() }} title="" size="lg">
          <div className="flex flex-col -mt-4 -mx-1">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">
                  {otherUserName(openRoom)[0]}
                </div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{otherUserName(openRoom)}</p>
                  <p className="text-xs text-gray-500">{openRoom.skill_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${statusColor[openRoom.status]}`}>
                  {openRoom.status}
                </span>
                {isReadOnly(openRoom) && (
                  <span className="flex items-center gap-1 text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                    <Lock size={10} /> Read only
                  </span>
                )}
              </div>
            </div>

            <ChatBody
              room={openRoom}
              currentUserId={currentUser.id}
              isReadOnly={isReadOnly(openRoom)}
              otherUserName={otherUserName(openRoom)}
              onRoomUpdate={updated => setOpenRoom(updated)}
              onReviewDone={() => refetch()}
            />
          </div>
        </Modal>
      )}
    </div>
  )
}

// ── Skill Person Card ──────────────────────────────────────────────────────
export const SkillPersonCard: React.FC<{
  skill: {
    id: number
    user: number
    user_name: string
    user_role: string
    skill_name: string
    area_name: string | null
    pin_code: string | null
    description: string
  }
}> = ({ skill }) => {
  const currentUser = useAuthStore(s => s.user)
  const [chatOpen, setChatOpen]       = useState(false)
  const [reviewsOpen, setReviewsOpen] = useState(false)

  const canChat = currentUser?.id !== skill.user

  return (
    <>
      <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 hover:border-blue-200 hover:bg-blue-50/30 transition">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
          {skill.user_name[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-gray-800 text-sm">{skill.user_name}</p>
            <Badge label={skill.user_role} variant="blue" />
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            {skill.skill_name}
            {skill.area_name && <span> · {skill.area_name} {skill.pin_code && `(${skill.pin_code})`}</span>}
          </p>
          {skill.description && <p className="text-xs text-gray-400 mt-0.5">{skill.description}</p>}
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            <UserRatingSummary userId={skill.user} />
            <button onClick={() => setReviewsOpen(true)} className="text-xs text-blue-500 hover:underline">
              View reviews
            </button>
          </div>
        </div>
        {canChat && (
          <button onClick={() => setChatOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition flex-shrink-0">
            <MessageCircle size={13} /> Chat
          </button>
        )}
      </div>

      <ChatModal open={chatOpen} onClose={() => setChatOpen(false)}
        skillUserId={skill.user} skillUserName={skill.user_name}
        skillId={undefined} skillName={skill.skill_name} />

      <ReviewsModal open={reviewsOpen} onClose={() => setReviewsOpen(false)}
        userId={skill.user} userName={skill.user_name} />
    </>
  )
}